"""Interactive profile assistant. Run this file from the project directory."""
from memory_agent import Agent
from memory_agent.profile import LABELS
from memory_agent.runtime import EMBEDDING_MODEL, MODEL, open_memory


def main():
    agent = Agent(open_memory())
    print(f"Local memory agent | {MODEL} | {EMBEDDING_MODEL}")
    print("memories | forget name/location/occupation/language | exit")
    print("Use fictional data. Forget removes active records only. History can remain.")
    while True:
        try:
            text = input("You: ").strip()
            command = text.casefold()
            if not text:
                continue
            if command == "exit":
                break
            if command == "memories":
                print("\n".join(r["memory"] for r in agent.records()) or "No active memories.")
            elif command.startswith("forget "):
                slot = command[7:].strip()
                if slot in LABELS:
                    print(agent.forget(slot), slot)
                else:
                    print("Choose name, location, occupation or language.")
            else:
                result = agent.chat(text)
                print("AI:", result["answer"])
                for field, action in result["actions"].items():
                    print(f"{field} {action}")
                print(" | ".join(f"{k} {v:.1f} ms" for k, v in result["timings_ms"].items()))
        except (EOFError, KeyboardInterrupt):
            print()
            break
        except Exception as error:
            print(f"{type(error).__name__}. Check services and active memories before retrying.")


if __name__ == "__main__":
    main()
