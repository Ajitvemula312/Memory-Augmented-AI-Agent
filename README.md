# Memory-Augmented AI Agent

A local assistant that remembers a small profile across sessions. Tell it you live in Stockholm, move to Hyderabad, then ask where you live. The stored location should change once. Repeating the same fact should leave one record. The command `forget location` removes that active field.

[Benchmark results](BENCHMARKS.md) · [Implementation review](docs/REVIEW.md) · [API guide](docs/API.md) · [Attribution](ATTRIBUTION.md)

The Python CLI uses Qwen2.5 3B Instruct and Nomic Embed Text through Ollama, with Mem0 and Qdrant for persistence and semantic search. The default CLI and benchmark need no cloud API keys. The original tutorial scripts are separate and can contact external services.

## Measured results

On 22 December 2026 the restructured agent answered **100/100** questions correctly in a controlled test of 25 preloaded synthetic profiles. It answered all 50 updated-fact questions correctly and abstained on all 13 deleted preferences. Append-only memory scored 57/100.

Mean retrieval took **47.93 ms**. Mean response time was **338.76 ms** and p95 was **478.35 ms**. The test measures retrieval and answer generation after profile setup. The [full comparison](BENCHMARKS.md) includes the faster earlier run, the first-call delay and the limits of this evaluation.

## Start locally on Windows

Use PowerShell in the checkout root. The original runs used Python 3.10.8. Install Docker Desktop and Ollama first. If the existing virtual environment works, keep it and skip the first two commands.

```powershell
py -3.10 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
docker compose -f .\docker\docker-compose.yml config --quiet
docker compose -f .\docker\docker-compose.yml ps -a
```

For a new installation, start Qdrant with the following command. For an existing stopped service, use `docker compose -f .\docker\docker-compose.yml start qdrant`. Leave an existing running service in place during validation. The Compose file keeps storage at `docker/qdrant_data` and uses the image digest captured on the original machine. Back up actual Qdrant data before changing a running service.

```powershell
docker compose -f .\docker\docker-compose.yml up -d qdrant
```

Check the installed models with `ollama list`. Pull missing models only. A later pull of a mutable tag can change benchmark results.

```powershell
ollama pull qwen2.5:3b-instruct
ollama pull nomic-embed-text:latest
```

When Qdrant reports readiness, launch the CLI.

```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:6333/readyz"
.\.venv\Scripts\python.exe .\local_memory_agent.py
```

Try these messages one at a time with a fictional profile.

| Message | What to check |
|---|---|
| `My name is Alex.` | The name is added. |
| `I live in Stockholm.` | Location is stored separately. |
| `I moved from Stockholm to Hyderabad.` | Location is updated. |
| `I live in Hyderabad.` | A duplicate should produce NONE. |
| `Where do I currently live?` | Retrieval should supply the current city without writing anything. |
| `memories` | Inspect active records directly. |
| `forget location` | Remove active location records. |
| `exit` | Close the session. Reopen to check persistence. |

The CLI uses the shared local identity `demo_user`. Anyone using that CLI can access its records. Use synthetic data. The four managed fields are name, location, occupation and favourite programming language. The revised automatic extractor accepts these fields only. Older free-form records may still be retrieved. Deleting an active record does not establish deletion from history, logs, backups or free-form text.

## How a turn works

```mermaid
flowchart TD
    A["CLI or local API"] --> B{"Question?"}
    B -->|Yes| G["Search user memories"]
    B -->|No| C{"Explicit profile field?"}
    C -->|Yes| D["Parse and normalize"]
    C -->|No| E["Extract candidates with Qwen"]
    E --> F["Validate values and conflicts"]
    D --> H["Apply memory changes"]
    F --> H
    H --> G
    G --> I["Use up to five matches"]
    I --> J["Generate answer with Qwen"]
    J --> K["Return answer and timings"]
```

Mem0 writes canonical text with inference disabled. The agent checks an update before removing duplicates. The retrieval filter uses the selected user's identity. Questions matching the CLI heuristics skip writes. Stored facts can influence generated text, so check the active records directly for important changes.

| Process | Qdrant collection | Scope |
|---|---|---|
| CLI, retrieval latency and diagnostics | `local_agent_memory` | Persistent demo identity |
| Optional API | `local_agent_api` | Identity mapped from a configured token |
| Benchmark | `local_agent_benchmark` | Unique run, profile and policy IDs |
| Write and isolation tests | `local_agent_integration` | Temporary test IDs |
| Legacy CLI | `local_agent_legacy` | Separate demonstration data |

## Verify the checkout

The offline suite uses injected model and storage doubles. It runs without a model download. Five optional API tests require FastAPI and HTTPX. The GitHub Actions workflow runs the standard-library suite separately from those tests.

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

The following checks use live services. The first two create temporary integration records and try to remove them on exit. The third checks extraction from one synthetic multi-fact sentence. Generation may vary by model build.

```powershell
.\.venv\Scripts\python.exe .\local_memory_test.py
.\.venv\Scripts\python.exe .\isolation_test.py
.\.venv\Scripts\python.exe .\extraction_test.py
```

Run the [benchmark protocol](BENCHMARKS.md) after the live checks. See the [FastAPI guide](docs/API.md) for the optional local service.

## Project map

| Entry point | Purpose |
|---|---|
| `memory_agent/` | Profile parser, scoped agent, runtime configuration, temporary cleanup and optional API |
| `local_memory_agent.py` | Interactive CLI for the managed profile |
| `local_memory_agent_v1.py` | Historical append-only CLI with isolated storage |
| `benchmark.py` | Seeded comparison and offline CSV verification |
| `latency_test.py`, `performance_diagnostic.py` | First-call measurements and local connection diagnostics |
| `tests/` | Offline regression suite |
| `docker/` | Loopback-bound Qdrant service |
| `01-*`, `02-*`, `cloud/`, `oss/` | Original tutorial examples. Review before running. |

The original source attribution and both licence files are retained. See [ATTRIBUTION.md](ATTRIBUTION.md).
