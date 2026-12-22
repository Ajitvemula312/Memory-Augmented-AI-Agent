"""Inspect the real extraction path on a synthetic statement without storage."""
from memory_agent import Agent


def main():
    agent = Agent(None)
    facts, source = agent.extract(
        "My name is Alex. I work as a machine learning engineer and "
        "my favourite programming language is Python."
    )
    print("Extraction path", source)
    for fact in facts:
        print(fact)
    expected = {
        "The user's name is Alex.", "The user's occupation is machine learning engineer.",
        "The user's favourite programming language is Python.",
    }
    if set(facts) != expected:
        raise SystemExit("Extraction differed from the three expected synthetic facts.")


if __name__ == "__main__":
    main()
