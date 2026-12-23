# Recall

[Try the browser demo](https://ajitvemula312.github.io/Memory-Augmented-AI-Agent/) · [Run it locally](#run-it-locally) · [API guide](docs/API.md) · [Benchmarks](BENCHMARKS.md)

Recall is a local AI assistant that remembers your name, where you live, what you do and your favourite programming language.

[![Recall’s home screen with the chat box, New chat button and Memory panel control](docs/recall.jpg)](https://ajitvemula312.github.io/Memory-Augmented-AI-Agent/)

The first version had a problem. If I said “I live in Hyderabad” and later “I moved to Bangalore”, it saved both cities. A search for “Where do I live?” could bring back both, leaving the model to guess which one was current.

I moved that decision into the code that saves the memory. Now when you tell Recall you’ve moved, it updates your location and checks that the change stuck.

## Try it in your browser

Open the [demo](https://ajitvemula312.github.io/Memory-Augmented-AI-Agent/) and click **Try an example**. That loads a fictional profile for Alex, who lives in Hyderabad.

1. Send `I moved to Bangalore.`
2. Click **New chat** and ask `Where do I live?`
3. Open **Memory**, remove the location and ask again. This time, Recall should say it doesn’t know.

The demo uses a small text classifier and rules that run in your browser. Each tab has its own chats and profile. Reloading clears both.

## Run it locally

The Python version keeps your profile between sessions. Ollama runs Qwen2.5 3B Instruct and Nomic Embed Text. Mem0 stores and searches the profile in Qdrant. No cloud API key is needed.

I used Python 3.10 on Windows. Start Docker Desktop and Ollama, then run these commands in PowerShell.

```powershell
git clone https://github.com/Ajitvemula312/Memory-Augmented-AI-Agent.git
Set-Location Memory-Augmented-AI-Agent
py -3.10 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
docker compose -f .\docker\docker-compose.yml up -d qdrant
ollama pull qwen2.5:3b-instruct
ollama pull nomic-embed-text:latest
```

Check that Qdrant is ready, then start the chat.

```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:6333/readyz"
.\.venv\Scripts\python.exe .\local_memory_agent.py
```

On a fresh profile, try these lines one at a time. The CLI prints the changes it makes, so you can check what it actually saved.

| You type | What to look for |
| --- | --- |
| `I live in Hyderabad.` | `location ADD` |
| `I moved to Bangalore.` | `location UPDATE` |
| `I live in Bangalore.` | `location NONE` because it’s already saved |
| `memories` | One current location, Bangalore |

Type `exit`, start the chat again and ask `Where do I live?` You should still get Bangalore.

To remove a detail, use `forget location`, `forget name`, `forget occupation` or `forget language`. This removes the active record. History, logs and backups may still contain it.

Use fictional details in the CLI. Everyone using it against the same database shares the `demo_user` profile. The [FastAPI service](docs/API.md) uses a separate collection and maps each access token to a user.

## How a turn works

The [parser](memory_agent/profile.py) recognises statements like `I now work as a teacher.` If you introduce yourself in a longer message, [the agent](memory_agent/agent.py) can ask Qwen to pick out several facts. It checks that each value appears in your message. A suggestion from Qwen can fill an empty field, but it can’t overwrite a different value you’ve already saved.

When you ask a question, Recall searches your profile and passes up to five matching records to Qwen.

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

## What changed in the benchmark

I gave 25 fictional people a new job and a new city, then asked the same four questions about each person. I marked 13 language preferences for deletion. When asked about one of those preferences, the model should answer `UNKNOWN`.

| Memory policy | Correct overall | Correct city or job after a change | Correctly answered `UNKNOWN` |
| --- | ---: | ---: | ---: |
| No memory | 13/100 | 0/50 | 13/13 |
| Keep every entry | 57/100 | 20/50 | 0/13 |
| Update or remove old entries | 100/100 | 50/50 | 13/13 |

The same model got **20 of 50** changed facts right when I kept every entry and **50 of 50** when I updated them. The five-record limit matters here. The first version had six facts to choose from, while the updated profiles had just three or four.

The [benchmark](benchmark.py) loads the facts directly and uses fixed questions. That 100/100 covers retrieval and answering on this dataset. Extracting facts from a conversation is a separate test. [Full results and timings](BENCHMARKS.md)

## Run the checks

The core tests run offline. Five API tests need the [optional dependencies](docs/API.md).

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

With Qdrant and Ollama running, you can also test writing and reading memories, check that two users stay separate, and repeat the benchmark.

```powershell
.\.venv\Scripts\python.exe .\local_memory_test.py
.\.venv\Scripts\python.exe .\isolation_test.py
.\.venv\Scripts\python.exe .\extraction_test.py
.\.venv\Scripts\python.exe .\benchmark.py --profiles 25
```

## Where this started

This project grew out of [Dave Ebbelaar’s Mem0 tutorial](https://github.com/daveebbelaar/ai-cookbook/tree/main/knowledge/mem0). The original quickstarts and the examples in `cloud/` and `oss/` are still here. Some of them need external services. My work on profile updates, retrieval and the API lives in [`memory_agent/`](memory_agent/).

[Implementation notes](docs/REVIEW.md) · [Attribution](ATTRIBUTION.md) · [Project licence](LICENSE) · [Tutorial licence](LICENCE)
