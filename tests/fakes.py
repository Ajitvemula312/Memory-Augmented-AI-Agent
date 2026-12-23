"""Deterministic test doubles. Never contact Mem0, Qdrant or Ollama."""
from copy import deepcopy
from types import SimpleNamespace


def reply(content):
    return SimpleNamespace(message=SimpleNamespace(content=content), prompt_eval_count=8, eval_count=1)


class InMemory:
    def __init__(self):
        self.data = {}
        self.index = 0
        self.searches = []

    def add(self, text, *, user_id, infer):
        assert infer is False and user_id
        self.index += 1
        key = str(self.index)
        self.data[key] = {"memory": text, "id": key, "user_id": user_id}
        return {"results": [deepcopy(self.data[key])]}

    def get_all(self, *, filters):
        assert set(filters) == {"user_id"}
        return {"results": [deepcopy(r) for r in self.data.values() if r["user_id"] == filters["user_id"]]}

    def search(self, query, *, filters, threshold):
        assert threshold == 0.0
        self.searches.append(filters["user_id"])
        return self.get_all(filters=filters)

    def update(self, *, memory_id, text):
        self.data[memory_id]["memory"] = text

    def delete(self, memory_id):
        del self.data[memory_id]
