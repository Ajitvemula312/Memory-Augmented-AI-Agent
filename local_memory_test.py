"""Write, retrieve and remove a temporary profile in the integration collection."""
import uuid
from memory_agent import Agent
from memory_agent.runtime import open_memory
from memory_agent.temporary import cleanup_temporary


def main():
    memory = open_memory("tests")
    agent = Agent(memory, "smoke_" + uuid.uuid4().hex)
    try:
        agent.upsert("language", "Python")
        if "Python" not in agent.retrieve("What is my favourite programming language?"):
            raise RuntimeError("No matching memory retrieved")
    finally:
        cleanup_temporary(memory, [agent.user_id])
    print("Write, retrieval and cleanup passed.")


if __name__ == "__main__":
    main()
