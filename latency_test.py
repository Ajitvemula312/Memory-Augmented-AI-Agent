"""Measure the first and subsequent lookups without printing the stored text."""
import time
import statistics
from memory_agent import Agent
from memory_agent.runtime import open_memory


def main():
    agent = Agent(open_memory())
    if not agent.records():
        raise RuntimeError("No demo memories available.")

    question = "Where do I currently live?"

    times = []

    print("\n===== RETRIEVAL LATENCY TEST =====\n")

    for i in range(10):
        start = time.perf_counter()
        context = agent.retrieve(question)
        elapsed = (
            time.perf_counter() - start
        ) * 1000
        if not context:
            raise RuntimeError("Empty retrieval. Check the demo profile.")
        times.append(elapsed)
        print(f"Trial {i + 1}: {elapsed:.2f} ms")

    print("\n========== RESULTS ==========")

    print(f"First retrieval: {times[0]:.2f} ms")

    print(f"Mean latency: {statistics.mean(times):.2f} ms")

    print(f"Median latency: {statistics.median(times):.2f} ms")

    print(f"Minimum latency: {min(times):.2f} ms")

    print(f"Maximum latency: {max(times):.2f} ms")

    print(
        f"Subsequent retrieval mean: "
        f"{statistics.mean(times[1:]):.2f} ms"
    )


if __name__ == "__main__":
    main()
