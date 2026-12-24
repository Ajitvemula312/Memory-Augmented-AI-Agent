# Run the optional local API

This is a development adapter for the reviewed agent. It listens on loopback when started as shown below. The API uses a dedicated collection and a server-side mapping from tokens to user IDs. The demo CLI and API deliberately do not share profiles.

## Start a separate environment

Use a separate environment to preserve the one used for the recorded benchmark. The pinned direct dependencies reflect the uploaded core environment and the API review environment. Their combined installation still needs confirmation on the target host.

```powershell
py -3.10 -m venv .venv-api
.\.venv-api\Scripts\python.exe -m pip install -r requirements-api.txt
.\.venv-api\Scripts\python.exe -m pip check
.\.venv-api\Scripts\python.exe -m unittest discover -s tests -v
```

Verify that Qdrant and both models are available. In PowerShell, generate a private token in memory. Keep this window open. The example uses a background job so you can call the server in the same shell. A new token for the same user ID can still access that user's stored records.

```powershell
$token = .\.venv-api\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(32))"
$env:MEMORY_AGENT_KEYS = @{ demo_api = $token } | ConvertTo-Json -Compress
$service = Start-Job -ArgumentList (Get-Location).Path -ScriptBlock {
    param($project)
    Set-Location -LiteralPath $project
    .\.venv-api\Scripts\python.exe -m uvicorn memory_agent.api:create_app --factory --host 127.0.0.1 --port 8000 --workers 1 --no-access-log
}
```

After startup, try the following commands. If the service is unavailable, inspect the job with `Receive-Job -Job $service -Keep`. The health endpoint checks the web process alone. The write and read calls exercise storage. Chat also exercises generation.

```powershell
$base = 'http://127.0.0.1:8000'
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "$base/health"
Invoke-RestMethod -Method Put -Uri "$base/memories/location" -Headers $headers -ContentType 'application/json' -Body '{"value":"Helsinki"}'
Invoke-RestMethod -Method Post -Uri "$base/chat" -Headers $headers -ContentType 'application/json' -Body '{"message":"Where do I live?"}'
Invoke-RestMethod -Method Get -Uri "$base/memories" -Headers $headers
Invoke-RestMethod -Method Delete -Uri "$base/memories/location" -Headers $headers
```

### Compare a saved notebook

While the server is running, use the same headers as above. **Save or open notebook** in the browser downloads the JSON file.

```powershell
$book = Get-Content -LiteralPath "$HOME\Downloads\recall-notebook.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$request = @{ question = "Compare accuracy in S1 and S2"; notebook = $book; offline = $true } | ConvertTo-Json -Depth 8
$body = [System.Text.Encoding]::UTF8.GetBytes($request)
$result = Invoke-RestMethod -Method Post -Uri "$base/research/compare" -Headers $headers -ContentType 'application/json; charset=utf-8' -Body $body
$result.evidence | Format-Table source, revision, line, quote -Wrap
```

Set the offline flag to false to request a draft from local Qwen. Each claim lists evidence IDs. Match each ID against the evidence array to read the exact quote and its source line. A valid ID alone cannot establish that the claim follows from the quote.

The endpoint accepts up to 40 notes of 60,000 characters each. It skips unchecked sources. The request supplies the whole notebook each time and the server keeps it separate from profile memory. A status of **no_match** means retrieval found nothing. **no_supported_draft** means the model returned no usable claims. Retrieved passages remain available in the response.

### Stop the server

Use a fictional test identity with an empty profile. A PUT replaces its existing slot. Stop the local service when finished.

```powershell
Stop-Job -Job $service
Remove-Job -Job $service
Remove-Item Env:MEMORY_AGENT_KEYS
Remove-Variable token, headers
```

| Route | Request | Behavior |
|---|---|---|
| GET /health | No token | Process liveness only |
| GET /memories | Bearer token | Current user's active memory text |
| PUT /memories/{slot} | JSON value | Add or replace a supported field |
| DELETE /memories/{slot} | Bearer token | Forget one active field |
| POST /research/compare | Notebook, question and optional offline flag | Matching passages and optional cited claims |
| POST /chat | JSON message | Answer with memory actions and stage timings |

Slots are `name`, `location`, `occupation` and `language`. A token maps to one user through `MEMORY_AGENT_KEYS`. Keys must be unique, random URL-safe tokens of at least 32 characters. The server rejects unknown request body fields. It serializes access in one process. Writes can succeed before a later generation failure. Inspect memories before retrying a failed chat.

## Boundaries

This local prototype has no public identity provider, network TLS termination, load testing, distributed write coordination or full history erasure. Keep it on loopback. Bearer tokens do not protect Qdrant from other local users. A production release needs independent service access controls, session lifecycle management, request limits, backup and deletion policies, and integration tests on the deployment host.
