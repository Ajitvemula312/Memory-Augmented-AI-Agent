"""Optional loopback FastAPI adapter for one trusted local process."""
import json
import os
import re
import secrets
from functools import lru_cache
from threading import RLock
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field

from .agent import Agent
from .research import compare
from .runtime import complete, open_memory

Slot = Literal["name", "location", "occupation", "language"]
auth = HTTPBearer(auto_error=False)


class Text(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    message: str = Field(min_length=1, max_length=2000)


class Comparison(BaseModel):
    model_config = ConfigDict(extra="forbid")
    notebook: dict
    question: str = Field(min_length=1, max_length=2000)
    offline: bool = Field(default=False, strict=True)


class ProfileValue(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    value: str = Field(min_length=1, max_length=120)


def credentials():
    try:
        keys = json.loads(os.environ.get("MEMORY_AGENT_KEYS", "{}"))
    except ValueError:
        raise RuntimeError("Set MEMORY_AGENT_KEYS to a JSON object") from None
    if not isinstance(keys, dict) or not keys or not all(
        re.fullmatch(r"[A-Za-z0-9_-]{1,64}", uid) and isinstance(token, str)
        and re.fullmatch(r"[A-Za-z0-9_-]{32,128}", token)
        for uid, token in keys.items()
    ) or len(set(keys.values())) != len(keys):
        raise RuntimeError("Configure one unique private token per user in MEMORY_AGENT_KEYS")
    return keys


def create_app(memory_factory=None, generate=complete):
    keys = credentials()
    app = FastAPI(title="Recall", version="0.2.0", docs_url=None, redoc_url=None)
    lock = RLock()

    @lru_cache(maxsize=1)
    def store():
        return memory_factory() if memory_factory is not None else open_memory("api")

    def identify(bearer: HTTPAuthorizationCredentials | None = Depends(auth)):
        if bearer and bearer.credentials.isascii():
            for uid, token in keys.items():
                if secrets.compare_digest(token, bearer.credentials):
                    return uid
        raise HTTPException(status_code=401, detail="Bearer token required",
                            headers={"WWW-Authenticate": "Bearer"})

    def execute(uid, operation):
        # A write followed by verification must not interleave with a second chat.
        with lock:
            try:
                return operation(Agent(store(), uid, generate=generate))
            except ValueError:
                raise HTTPException(422, "Invalid profile value or message") from None
            except Exception:
                raise HTTPException(503, "Local service error. Check active records before retrying.") from None

    @app.middleware("http")
    async def no_store(request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(RequestValidationError)
    async def invalid(request, exc):
        return JSONResponse(status_code=422, content={"detail": "Invalid request"})

    @app.get("/health")
    def health():
        return {"status": "alive"}

    @app.post("/research/compare")
    def research(data: Comparison, uid: str = Depends(identify)):
        # Notebook evidence belongs to this request. Never read or write profile memory.
        with lock:
            try:
                return compare(data.notebook, data.question, generate=generate, offline=data.offline)
            except ValueError:
                raise HTTPException(422, "Invalid question, notebook or source selection") from None
            except Exception:
                raise HTTPException(503, "Local research service unavailable") from None

    @app.post("/chat")
    def chat(data: Text, uid: str = Depends(identify)):
        return execute(uid, lambda agent: agent.chat(data.message))

    @app.get("/memories")
    def memories(uid: str = Depends(identify)):
        return execute(uid, lambda agent: {"memories": [r["memory"] for r in agent.records()]})

    @app.put("/memories/{slot}")
    def put(slot: Slot, data: ProfileValue, uid: str = Depends(identify)):
        return execute(uid, lambda agent: {"action": agent.upsert(slot, data.value)})

    @app.delete("/memories/{slot}")
    def forget(slot: Slot, uid: str = Depends(identify)):
        return execute(uid, lambda agent: {"action": agent.forget(slot)})

    return app
