"""Read-only diagnostic with fixed order and warmup. Use synthetic demo records."""
import os
import time
import statistics
from memory_agent.runtime import config_for, MODEL, EMBEDDING_MODEL

QUERY = "Where do I currently live?"
USER_ID = "demo_user"
TRIALS = 5


def measure(label, operation, trials=TRIALS):
    timings = []
    print(f"\n--- {label} ---")
    for i in range(trials):
        start = time.perf_counter()
        operation()
        elapsed = (
            time.perf_counter() - start
        ) * 1000
        timings.append(elapsed)
        print(
            f"Trial {i + 1}: "
            f"{elapsed:.2f} ms"
        )
    print(
        f"Mean:   "
        f"{statistics.mean(timings):.2f} ms"
    )
    print(
        f"Median: "
        f"{statistics.median(timings):.2f} ms"
    )
    print(
        f"Min:    {min(timings):.2f} ms"
    )
    print(
        f"Max:    {max(timings):.2f} ms"
    )
    return statistics.mean(timings)


def create_memory(host):
    from mem0 import Memory
    config = config_for("demo")
    config["vector_store"]["config"][
        "host"
    ] = host
    config["llm"]["config"][
        "ollama_base_url"
    ] = f"http://{host}:11434"
    config["embedder"]["config"][
        "ollama_base_url"
    ] = f"http://{host}:11434"
    return Memory.from_config(config)


def search(memory):
    result = memory.search(
        QUERY,
        filters={"user_id": USER_ID},
        threshold=0.0
    )
    if not result.get("results"):
        raise RuntimeError(
            "No demonstration memories retrieved."
        )
    return result


def run_diagnostic(host):
    import ollama
    from qdrant_client import QdrantClient
    print("\n" + "=" * 55)
    print(f"TESTING HOST: {host}")
    print("=" * 55)
    client = ollama.Client(
        host=f"http://{host}:11434"
    )
    qdrant = QdrantClient(
        host=host,
        port=6333
    )
    memory = create_memory(host)
    # Warm up both models before measurement.
    client.chat(
        model=MODEL,
        messages=[
            {
                "role": "user",
                "content": "Say READY"
            }
        ],
        options={
            "num_predict": 8,
            "temperature": 0
        },
        keep_alive="30m"
    )
    embedding = client.embed(
        model=EMBEDDING_MODEL,
        input=QUERY,
        keep_alive="30m"
    )
    print(
        "Embedding dimensions:",
        len(embedding.embeddings[0])
    )
    print(
        "Stored memories:",
        len(
            memory.get_all(
                filters={"user_id": USER_ID}
            ).get("results", [])
        )
    )
    results = {}
    # Test 1: Direct Qdrant communication.
    results["qdrant"] = measure(
        "Qdrant connection",
        lambda: qdrant.get_collections()
    )
    # Test 2: Direct embedding generation.
    results["embedding"] = measure(
        "Ollama embedding",
        lambda: client.embed(
            model=EMBEDDING_MODEL,
            input=QUERY,
            keep_alive="30m"
        )
    )
    # Test 3: Repeated Mem0 retrieval.
    results["retrieval"] = measure(
        "Repeated Mem0 retrieval",
        lambda: search(memory)
    )
    # Test 4: Alternating LLM and retrieval.
    print("\n--- Alternating LLM and retrieval ---")
    alternating_times = []
    for i in range(TRIALS):
        client.chat(
            model=MODEL,
            messages=[
                {
                    "role": "user",
                    "content": "Say READY"
                }
            ],
            options={
                "num_predict": 8,
                "temperature": 0
            },
            keep_alive="30m"
        )
        start = time.perf_counter()
        search(memory)
        elapsed = (
            time.perf_counter() - start
        ) * 1000
        alternating_times.append(elapsed)
        print(
            f"Trial {i + 1}: "
            f"{elapsed:.2f} ms"
        )
    results["alternating"] = statistics.mean(
        alternating_times
    )
    print(
        f"Mean alternating retrieval: "
        f"{results['alternating']:.2f} ms"
    )
    qdrant.close()
    return results


def main():
    os.environ["MEM0_TELEMETRY"] = "false"
    print("\nMEMORY AGENT PERFORMANCE DIAGNOSTIC")
    localhost_results = run_diagnostic(
        "localhost"
    )
    ipv4_results = run_diagnostic(
        "127.0.0.1"
    )
    print("\n" + "=" * 65)
    print("FINAL PERFORMANCE COMPARISON")
    print("=" * 65)
    print(
        f"{'Operation':<25}"
        f"{'localhost':>15}"
        f"{'127.0.0.1':>15}"
    )
    for key in localhost_results:
        print(
            f"{key:<25}"
            f"{localhost_results[key]:>12.2f} ms"
            f"{ipv4_results[key]:>12.2f} ms"
        )
    old = localhost_results["retrieval"]
    new = ipv4_results["retrieval"]
    reduction = (
        (old - new) / old * 100
        if old > 0 else 0
    )
    print(
        f"\nRetrieval latency reduction: "
        f"{reduction:.2f}%"
    )
    print("\nDiagnostic completed.")


if __name__ == "__main__":
    main()
