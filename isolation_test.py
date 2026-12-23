"""Six integration checks using unique users outside the interactive collection."""
import uuid
from memory_agent import Agent
from memory_agent.runtime import open_memory
from memory_agent.temporary import cleanup_temporary


def main():
    memory = open_memory("tests")
    run_id = uuid.uuid4().hex
    user_a = Agent(memory, f"isolation_a_{run_id}")
    user_b = Agent(memory, f"isolation_b_{run_id}")
    results = []

    try:
        print("\n===== MULTI-USER ISOLATION TEST =====\n")
        user_a.upsert("name", "Alice")
        user_a.upsert("location", "London")
        user_b.upsert("name", "Bob")
        user_b.upsert("location", "Paris")
        a_records = user_a.records()
        b_records = user_b.records()
        a_facts = {
            record["memory"] for record in a_records
        }
        b_facts = {
            record["memory"] for record in b_records
        }
        results.append((
            "User A storage",
            a_facts == {
                "The user's name is Alice.",
                "The user's current location is London."
            }
        ))
        results.append((
            "User B storage",
            b_facts == {
                "The user's name is Bob.",
                "The user's current location is Paris."
            }
        ))
        a_context = user_a.retrieve(
            "What is my name and where do I live?"
        )
        b_context = user_b.retrieve(
            "What is my name and where do I live?"
        )
        results.append((
            "User A retrieval isolation",
            "Alice" in a_context
            and "London" in a_context
            and "Bob" not in a_context
            and "Paris" not in a_context
        ))
        results.append((
            "User B retrieval isolation",
            "Bob" in b_context
            and "Paris" in b_context
            and "Alice" not in b_context
            and "London" not in b_context
        ))
        user_a.upsert("location", "Manchester")
        results.append((
            "Update isolation",
            {r["memory"] for r in user_b.records()} == b_facts
            and "Manchester" in {
                record["memory"].rstrip(".").split(" is ")[-1]
                for record in user_a.records()
            }
        ))
        user_a.forget("name")
        results.append((
            "Deletion isolation",
            not user_a.slot_records("name")
            and len(user_b.slot_records("name")) == 1
            and "Bob" in user_b.slot_records("name")[0]["memory"]
        ))
        print("\n========== TEST RESULTS ==========\n")
        passed = 0
        for name, status in results:
            print(
                f"{name}: "
                f"{'PASS' if status else 'FAIL'}"
            )
            passed += int(status)
        print(f"\nTests passed: {passed}/{len(results)}")
        print(
            f"Pass rate: "
            f"{passed / len(results) * 100:.2f}%"
        )

    finally:
        # Remove only records created by this test.
        cleanup_temporary(memory, (user_a.user_id, user_b.user_id))
        print("\nTemporary test memories removed.")

    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
