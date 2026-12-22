"""Cleanup for generated test profiles only. No collection-wide reset."""
import re
from .agent import Agent


def cleanup_temporary(memory, user_ids):
    ids = tuple(user_ids)
    if not all(re.fullmatch(
        r"(?:bench_[0-9a-f]{32}_[0-9]+_v[12]|isolation_[ab]_[0-9a-f]{32}|smoke_[0-9a-f]{32})", uid
    ) for uid in ids):
        raise ValueError("Cleanup requested for a non-test profile")
    failed = []
    for uid in ids:
        try:
            agent = Agent(memory, uid)
            for row in agent.records():
                memory.delete(row["id"])
            if agent.records():
                failed.append(uid)
        except Exception:
            failed.append(uid)
    if failed:
        raise RuntimeError("Check remaining temporary profiles: " + ", ".join(failed))
