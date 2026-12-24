import json
import os
import unittest
from unittest.mock import patch

from fakes import InMemory, reply

try:
    import fastapi
    import httpx
except ModuleNotFoundError:
    httpx = None

if httpx:
    from memory_agent.api import create_app


@unittest.skipUnless(httpx, "Optional API checks need fastapi and httpx")
class TestAPI(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.db = InMemory()
        self.a = {"Authorization": "Bearer " + "a" * 40}
        self.b = {"Authorization": "Bearer " + "b" * 40}
        env = {"MEMORY_AGENT_KEYS": json.dumps({"alice": "a"*40, "bob": "b"*40})}
        with patch.dict(os.environ, env):
            app = create_app(lambda: self.db, generate=lambda **kwargs: reply("Hello"))
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://local.test")
        self.addAsyncCleanup(self.client.aclose)

    async def test_token_required(self):
        self.assertEqual((await self.client.get("/health")).status_code, 200)
        self.assertEqual((await self.client.get("/memories")).status_code, 401)
        self.assertEqual((await self.client.get("/memories", headers={"Authorization":"Bearer bad"})).status_code, 401)

    async def test_startup_configuration(self):
        for keys in ("{}", "no", '{"a":"short"}', json.dumps({"a":"a"*40, "b":"a"*40})):
            with patch.dict(os.environ, {"MEMORY_AGENT_KEYS":keys}), self.assertRaises(RuntimeError):
                create_app()

    async def test_scoped_crud(self):
        for headers, name in [(self.a, "Sky"), (self.b, "River")]:
            res = await self.client.put("/memories/name", headers=headers, json={"value":name})
            self.assertEqual(res.json()["action"], "ADD")
        res = await self.client.put("/memories/name", headers=self.a, json={"value":"Kai"})
        self.assertEqual(res.json()["action"], "UPDATE")
        a = await self.client.get("/memories", headers=self.a)
        self.assertIn("Kai", a.text)
        self.assertNotIn("River", a.text)
        await self.client.delete("/memories/name", headers=self.a)
        self.assertEqual((await self.client.get("/memories", headers=self.a)).json()["memories"], [])
        self.assertIn("River", (await self.client.get("/memories", headers=self.b)).text)

    async def test_chat_and_identity(self):
        invalid = await self.client.post("/chat", headers=self.a, json={"message":"secret", "user_id":"bob"})
        self.assertEqual(invalid.status_code, 422)
        self.assertNotIn("secret", invalid.text)
        res = await self.client.post("/chat", headers=self.a, json={"message":"My name is Kai."})
        self.assertEqual(res.json()["actions"], {"name":"ADD"})
        self.assertEqual(self.db.searches, ["alice"])
        self.assertEqual(res.headers["cache-control"], "no-store")

    async def test_errors_with_no_raw_payload(self):
        def fail(**kwargs):
            raise RuntimeError("Private service detail")
        self.db.get_all = fail
        res = await self.client.get("/memories", headers=self.a)
        self.assertEqual(res.status_code, 503)
        self.assertNotIn("Private", res.text)

    async def test_notebook_requires_auth_and_stays_out_of_profile(self):
        endpoint = "/research/compare"
        payload = {"question": "Compare latency", "offline": True, "notebook": {
            "format": "recall-notes-1", "sources": [
                {"title": "One", "body": "Latency rose from 5 ms to 7 ms."},
                {"title": "Two", "body": "Latency fell from 9 ms to 2 ms."}]}}
        self.assertEqual((await self.client.post(endpoint, json=payload)).status_code, 401)
        response = await self.client.post(endpoint, headers=self.a, json=payload)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["cache-control"], "no-store")
        self.assertEqual(len(response.json()["evidence"]), 2)
        self.assertEqual(response.json()["status"], "extracts")
        self.assertFalse(self.db.data)
        self.assertFalse(self.db.searches)
        payload["notebook"]["sources"] = [{"title": "Other", "body": "No observations."}]
        other = await self.client.post(endpoint, headers=self.b, json=payload)
        self.assertEqual(other.json()["status"], "no_match")
        self.assertNotIn("7 ms", other.text)
        payload["user_id"] = "alice"
        self.assertEqual((await self.client.post(endpoint, headers=self.b, json=payload)).status_code, 422)
