"""Local services are constructed on demand. Imports do not start a database."""
import os
from copy import deepcopy
from functools import lru_cache

MODEL = "qwen2.5:3b-instruct"
EMBEDDING_MODEL = "nomic-embed-text:latest"
USER_ID = "demo_user"

CONFIG = {
    "vector_store": {
        "provider": "qdrant",
        "config": {
            "collection_name": "local_agent_memory",
            "host": "127.0.0.1",
            "port": 6333,
            "embedding_model_dims": 768,
        },
    },
    "llm": {
        "provider": "ollama",
        "config": {
            "model": MODEL,
            "temperature": 0,
            "max_tokens": 2000,
            "ollama_base_url": "http://127.0.0.1:11434",
        },
    },
    "embedder": {
        "provider": "ollama",
        "config": {
            "model": EMBEDDING_MODEL,
            "embedding_dims": 768,
            "ollama_base_url": "http://127.0.0.1:11434",
        },
    },
}

COLLECTIONS = {
    "demo": "local_agent_memory",
    "benchmark": "local_agent_benchmark",
    "tests": "local_agent_integration",
    "legacy": "local_agent_legacy",
    "api": "local_agent_api",
}


def config_for(purpose):
    config = deepcopy(CONFIG)
    config["vector_store"]["config"]["collection_name"] = COLLECTIONS[purpose]
    return config


def open_memory(purpose="demo"):
    os.environ["MEM0_TELEMETRY"] = "false"
    from mem0 import Memory
    return Memory.from_config(config_for(purpose))


@lru_cache(maxsize=1)
def local_client():
    from ollama import Client
    return Client(host=CONFIG["llm"]["config"]["ollama_base_url"], timeout=120)


def complete(**kwargs):
    return local_client().chat(model=MODEL, **kwargs)
