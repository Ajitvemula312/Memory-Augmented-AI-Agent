"""Compare no memory, append-only storage and managed storage on seeded profiles."""
import argparse
import csv
import math
import random
import statistics
import time
import uuid
from datetime import datetime
from pathlib import Path

from memory_agent import Agent
from memory_agent.agent import search_records
from memory_agent.profile import canonical, norm
from memory_agent.runtime import MODEL, complete, open_memory
from memory_agent.temporary import cleanup_temporary

SYSTEMS = [
    "baseline",
    "version_1",
    "version_2"
]

QUESTIONS = {
    "name": "What is my name?",
    "location": "Where do I currently live?",
    "occupation": "What is my current occupation?",
    "language": "What is my favourite programming language?"
}

FIRST_NAMES = [
    "Alex", "Jordan", "Morgan", "Taylor", "Casey"
]

LAST_NAMES = [
    "Reed", "Hayes", "Brooks", "Quinn", "Blake"
]

OLD_CITIES = [
    "Stockholm", "London", "Berlin", "Paris", "Oslo"
]

NEW_CITIES = [
    "Hyderabad", "Helsinki", "Tokyo", "Madrid", "Toronto"
]

OLD_JOBS = [
    "software engineer",
    "business analyst",
    "teacher",
    "accountant",
    "web developer"
]

NEW_JOBS = [
    "data scientist",
    "research engineer",
    "product manager",
    "security analyst",
    "machine learning engineer"
]

LANGUAGES = [
    "Python", "Java", "JavaScript", "Rust", "Go"
]


# SYNTHETIC BENCHMARK DATASET

def create_profiles(count):
    profiles = []
    for i in range(count):
        j = i % 5
        initial = {
            "name": (
                FIRST_NAMES[j] + " "
                + LAST_NAMES[(i // 5) % 5]
            ),
            "location": OLD_CITIES[j],
            "occupation": OLD_JOBS[j],
            "language": LANGUAGES[j]
        }
        current = initial.copy()
        current["location"] = NEW_CITIES[j]
        current["occupation"] = NEW_JOBS[j]
        # Delete the language preference
        # for alternating profiles.
        deleted_language = i % 2 == 0
        if deleted_language:
            current["language"] = None
        profiles.append({
            "profile_id": i + 1,
            "initial": initial,
            "current": current,
            "deleted_language": deleted_language
        })
    return profiles


def prepare_memories(memory, profile, users):
    # Both policies share the same database adapter, search and answer prompt.
    v1, v2 = (Agent(memory, key) for key in users)
    for slot, value in profile["initial"].items():
        v1.add(canonical(slot, value))
        v2.upsert(slot, value)
    for slot in ("location", "occupation"):
        v1.add(canonical(slot, profile["current"][slot]))
    for slot in ("location", "occupation"):
        v2.upsert(slot, profile["current"][slot])
    if profile["deleted_language"]:
        v2.forget("language")
    return v1, v2


def evaluate(memory, system, user_id, question, generate=complete):
    start = time.perf_counter()
    retrieval_time = 0.0
    records = []
    if system != "baseline":
        retrieval_start = time.perf_counter()
        records = search_records(memory, user_id, question)
        retrieval_time = (
            time.perf_counter() - retrieval_start
        )
    context = "\n".join(
        record["memory"]
        for record in records
    )
    if not context:
        context = "No stored information."
    generation_start = time.perf_counter()
    response = generate(
        messages=[
            {
                "role": "system",
                "content": (
                    "Answer the user's question using only "
                    "the stored personal information below. "
                    "Return only the requested value, "
                    "without explanation or introduction. "
                    "If the answer is unavailable or cannot "
                    "be determined, return UNKNOWN. "
                    "Do not guess.\n\n"
                    "Stored information:\n" + context
                )
            },
            {
                "role": "user",
                "content": question
            }
        ],
        options={
            "temperature": 0,
            "seed": 42,
            "num_predict": 64
        }
    )
    generation_time = (
        time.perf_counter() - generation_start
    )
    total_time = time.perf_counter() - start
    return {
        "answer": response.message.content.strip(),
        "retrieval_ms": retrieval_time * 1000,
        "generation_ms": generation_time * 1000,
        "total_ms": total_time * 1000,
        "prompt_tokens": getattr(response, "prompt_eval_count", None),
        "completion_tokens": getattr(response, "eval_count", None),
        "retrieved_count": len(records),
        "context": context
    }


def normalize_answer(answer):
    return norm(answer.strip().rstrip(".!?").strip().strip("\"'`"))


def score_answer(answer, expected):
    return int(normalize_answer(answer) == ("unknown" if expected is None else norm(expected)))


FIELDS = ["profile_id", "system", "category", "question", "expected", "answer", "correct",
          "retrieval_ms", "generation_ms", "total_ms", "prompt_tokens", "completion_tokens",
          "retrieved_count", "context"]


def run(memory, count, output_dir, generate=complete):
    if not 1 <= count <= 25:
        raise ValueError("Use 1 to 25 profiles")
    run_id = uuid.uuid4().hex
    output_dir.mkdir(parents=True, exist_ok=True)
    output = output_dir / f"benchmark_{datetime.now():%Y%m%d_%H%M%S}_{run_id}.csv"
    rng = random.Random(42)
    print(f"{count} profiles | {12 * count} answers | {MODEL} | {output}")
    generate(messages=[{"role": "user", "content": "Say READY"}],
             options={"temperature": 0, "num_predict": 8})
    with output.open("x", newline="", encoding="utf-8") as out:
        writer = csv.DictWriter(out, fieldnames=FIELDS)
        writer.writeheader()
        for profile in create_profiles(count):
            pid = profile["profile_id"]
            ids = [f"bench_{run_id}_{pid}_v{v}" for v in (1, 2)]
            try:
                v1, v2 = prepare_memories(memory, profile, ids)
                users = {"baseline": None, "version_1": v1.user_id, "version_2": v2.user_id}
                for category, question in QUESTIONS.items():
                    expected = profile["current"][category]
                    systems = SYSTEMS.copy()
                    rng.shuffle(systems)
                    for system in systems:
                        result = evaluate(memory, system, users[system], question, generate)
                        writer.writerow(dict(profile_id=pid, system=system, category=category,
                                             question=question, expected=expected or "UNKNOWN",
                                             correct=score_answer(result["answer"], expected), **result))
                        out.flush()
                print(f"Finished profile {pid}/{count}")
            finally:
                cleanup_temporary(memory, ids)
    return output


def read_csv(path, count):
    """Check every profile, question, system, answer and stored score before summarizing."""
    expected = {(p["profile_id"], system, category): p["current"][category]
                for p in create_profiles(count) for system in SYSTEMS for category in QUESTIONS}
    rows = []
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if not reader.fieldnames or len(reader.fieldnames) != len(set(reader.fieldnames)) or not set(FIELDS) <= set(reader.fieldnames):
            raise ValueError("CSV headers are missing or duplicated")
        for i, row in enumerate(reader, 2):
            if None in row or None in row.values():
                raise ValueError(f"Malformed CSV record {i}")
            key = (int(row["profile_id"]), row["system"], row["category"])
            if key not in expected:
                raise ValueError(f"Duplicate or unexpected evaluation at record {i}")
            target = expected.pop(key)
            if row["expected"] != (target or "UNKNOWN") or row["question"] != QUESTIONS[key[2]]:
                raise ValueError(f"Question or target mismatch at record {i}")
            row["correct"] = int(row["correct"])
            if row["correct"] != score_answer(row["answer"], target):
                raise ValueError(f"Saved score disagrees with normalized answer at record {i}")
            for field in ("retrieval_ms", "generation_ms", "total_ms"):
                value = float(row[field])
                if not math.isfinite(value) or value < 0:
                    raise ValueError(f"Invalid {field} at record {i}")
                row[field] = value
            if row["total_ms"] + 0.02 < row["retrieval_ms"] + row["generation_ms"]:
                raise ValueError(f"Inconsistent response duration at record {i}")
            for field in ("prompt_tokens", "completion_tokens", "retrieved_count"):
                if row[field] == "" and field != "retrieved_count":
                    row[field] = None
                else:
                    row[field] = int(row[field])
                    if row[field] < 0:
                        raise ValueError(f"Negative {field} at record {i}")
            if row["retrieved_count"] > 5 or (key[1] == "baseline" and
                    (row["retrieved_count"] or row["retrieval_ms"])):
                raise ValueError(f"Unexpected retrieval at record {i}")
            rows.append(row)
    if expected:
        raise ValueError(f"Missing {len(expected)} evaluations. Check --profiles or use a complete CSV.")
    return rows


def metrics(rows):
    def fraction(group):
        return sum(r["correct"] for r in group), len(group)

    known = [r for r in rows if r["expected"] != "UNKNOWN"]
    unknown = [r for r in rows if r["expected"] == "UNKNOWN"]
    updates = [r for r in rows if r["category"] in ("location", "occupation")]
    abstained, n = fraction(unknown)
    return {"accuracy": fraction(rows), "known": fraction(known), "updates": fraction(updates),
            "abstention": (abstained, n), "unsupported": (n - abstained, n)}


def summarize(rows):
    print("\nBENCHMARK SUMMARY")
    for system in SYSTEMS:
        group = [r for r in rows if r["system"] == system]
        print("\n" + system.upper())
        for name, (hits, total) in metrics(group).items():
            print(f"{name:18} {hits}/{total} ({hits/total:.2%})" if total else f"{name:18} n/a")
        for field in ("retrieval_ms", "generation_ms", "total_ms"):
            values = sorted(r[field] for r in group)
            p95 = values[math.ceil(len(values) * 0.95) - 1]
            print(f"{field:18} mean {statistics.mean(values):.2f} | "
                  f"median {statistics.median(values):.2f} | p95 {p95:.2f}")
        for field in ("prompt_tokens", "completion_tokens"):
            values = [r[field] for r in group if r[field] is not None]
            if values:
                print(f"{field:18} mean {statistics.mean(values):.2f} (n={len(values)})")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profiles", type=int, default=25, choices=range(1, 26))
    parser.add_argument("--verify", type=Path, help="Rescore a local benchmark CSV offline")
    args = parser.parse_args()
    path = args.verify or run(open_memory("benchmark"), args.profiles, Path("logs"))
    try:
        rows = read_csv(path, args.profiles)
    except (ValueError, OSError, csv.Error) as error:
        parser.error(str(error))
    summarize(rows)
    print(f"\nVerified {len(rows)} rows from {path.name}")


if __name__ == "__main__":
    main()
