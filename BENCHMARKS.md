# Profile-memory benchmark

**Managed memory scored 100/100 on the restructured implementation.** The append-only policy scored 57/100 and the no-memory baseline scored 13/100. All three scores were unchanged across the three runs. On the latest run, managed memory took 47.93 ms on average to retrieve context and 338.76 ms on average to answer, including retrieval.

## Latest run · 22 December 2026, 11:44

| Result | No memory | Append-only | Managed |
|---|---:|---:|---:|
| Normalized exact matches | 13/100 | 57/100 | 100/100 |
| Known facts | 0/87 | 57/87 | 87/87 |
| Updated city or occupation | 0/50 | 20/50 | 50/50 |
| Correct abstentions | 13/13 | 0/13 | 13/13 |
| Unsupported responses after deletion | 0/13 | 13/13 | 0/13 |
| Mean prompt tokens | 67.00 | 103.05 | 91.52 |
| Mean output tokens | 2.00 | 2.75 | 2.88 |

The 87 known answers include 25 names, 25 updated cities, 25 updated occupations and 12 retained language preferences. The 50 updates are a subset of the 87. The other 13 questions ask about a deleted language preference. Only these 13 enter the unsupported-response denominator. Always answering UNKNOWN would yield 13/100.

At the same model settings, managed memory gained **43 percentage points** in overall accuracy and **60 percentage points** on updated facts over append-only memory. Mean prompt length fell by **11.19%**. Mean response time fell by 6.40% even though mean retrieval took 0.51 ms longer.

### Latency distribution

All values are milliseconds. Each condition has 100 observations. The benchmark uses nearest-rank p95, the 95th smallest observation in a set of 100.

| Condition | Stage | Mean | Median | p95 |
|---|---|---:|---:|---:|
| No memory | Retrieval | 0.00 | 0.00 | 0.00 |
| No memory | Generation | 177.52 | 184.36 | 216.14 |
| No memory | Total | 177.53 | 184.36 | 216.15 |
| Append-only | Retrieval | 47.42 | 46.29 | 63.80 |
| Append-only | Generation | 314.49 | 309.05 | 435.43 |
| Append-only | Total | 361.92 | 356.02 | 495.06 |
| Managed | Retrieval | 47.93 | 45.11 | 70.01 |
| Managed | Generation | 290.82 | 277.75 | 428.66 |
| Managed | Total | 338.76 | 321.21 | 478.35 |

## Change across runs

Each run repeated the same 25 synthetic profiles, four question templates and three conditions. The verifier checked 300 rows per CSV. The three files contain 900 responses across repeated inputs. Only 100 responses per run contribute to the managed-memory score.

| Managed-memory metric | 6 Dec · original | 22 Dec · optimized | 22 Dec · restructured | Latest vs. original |
|---|---:|---:|---:|---:|
| Correct answers | 100/100 | 100/100 | 100/100 | Unchanged |
| Mean retrieval | 2,263.61 | 45.40 | 47.93 | 97.88% lower |
| Median retrieval | 2,077.33 | 45.25 | 45.11 | 97.83% lower |
| p95 retrieval | 4,139.31 | 65.15 | 70.01 | 98.31% lower |
| Mean generation | 435.59 | 261.36 | 290.82 | 33.24% lower |
| Mean response | 2,699.21 | 306.76 | 338.76 | 87.45% lower |
| Median response | 2,507.23 | 294.55 | 321.21 | 87.19% lower |
| p95 response | 4,632.80 | 422.08 | 478.35 | 89.67% lower |

**The latest run was slower than the first optimized run.** Mean response time rose 32.00 ms (10.43%) and p95 rose 56.27 ms (13.33%). Generation accounted for 29.46 ms of the mean change, retrieval for 2.53 ms, and context assembly and rounding for the remainder. No-memory mean response time also rose from 159.75 to 177.53 ms (+11.13%). One run per build cannot isolate a code change from system load or model state.

The first optimization replaced `localhost` with explicit IPv4 loopback addresses in Mem0 configuration. The restructured runner also points direct Ollama generation calls at loopback. The 97.99% retrieval and 88.64% response reductions describe the first optimized run against 6 December. The final column above compares the latest run with 6 December.

A separate ten-call retrieval test recorded 4,641.36 ms for the first call, 37.79 ms on average for the next nine and 498.15 ms across all ten. The benchmark includes a warm-up and profile setup before timed queries. Its means cannot predict first-request latency.

## What this measures

The runner writes canonical facts directly into the benchmark collection. Both memory conditions use the same Agent class, semantic search and generation prompt. The CSV labels `version_1` and `version_2` identify storage policies. The historical CLI is a separate program.

- The no-memory condition receives no stored information.
- The append-only policy keeps six facts including outdated values. At most five records reach the model.
- The managed policy replaces the city and occupation, and deletes the language preference for alternating profiles. Three or four active facts remain. Both conflict resolution and the five-record retrieval limit can affect the gap.

The generator is warmed once, condition order is shuffled with seed 42, and answers are compared with the expected value or UNKNOWN after normalization. The timer includes retrieval, context construction and generation. It excludes fact extraction, profile writes, the interactive chat prompt, authentication and HTTP delivery through the optional API.

## Reproduce or verify

Use the [local setup](README.md) and synthetic data. Model tags in the original environment were `qwen2.5:3b-instruct` (ID prefix `357c53fb659c`) and `nomic-embed-text:latest` (`0a109f422b47`). Optional spaCy and FastEmbed components were absent during local validation. A new benchmark generates its own profiles. The separate latency test needs one fictional location saved in the demo CLI.

```powershell
ollama list
.\.venv\Scripts\python.exe .\benchmark.py --profiles 25
```

For the three recorded runs, the local verifier checked row coverage, regenerated the expected targets and reconciled saved scores with normalized answers. The results above transcribe those printed summaries. The CSVs contain raw context and stay outside Git. To recheck them on the original machine without loading a model, run these commands.

```powershell
.\.venv\Scripts\python.exe .\benchmark.py --verify .\logs\benchmark_20261206_202650_3031702b.csv
.\.venv\Scripts\python.exe .\benchmark.py --verify .\logs\benchmark_20261222_111207_0848c0d1.csv
.\.venv\Scripts\python.exe .\benchmark.py --verify .\logs\benchmark_20261222_114449_26327d0357434db78937d3fdee22cfae.csv
```

## Limits and next experiment

The profiles reuse five related city, job and language combinations. A stronger test would vary fields independently, include paraphrased questions and corrections through the chat interface, and measure post-deletion behavior for more than one field. For timing comparisons, alternate builds over repeated trials on the same machine, keep model state comparable and report cold and warm results separately.
