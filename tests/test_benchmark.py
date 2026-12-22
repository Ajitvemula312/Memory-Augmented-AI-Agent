import csv
import io
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

import benchmark as b
from fakes import InMemory, reply


class TestBenchmark(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.directory = Path(folder.name)
        self.db = InMemory()

    def execute(self, count=1):
        # Deliberately abstain on every question. This should score 13/100 per arm.
        with redirect_stdout(io.StringIO()):
            return b.run(self.db, count, self.directory, lambda **kwargs: reply("UNKNOWN"))

    def test_complete_experiment_counts(self):
        path = self.execute(25)
        rows = b.read_csv(path, 25)
        self.assertEqual(len(rows), 300)
        self.assertEqual(len(self.db.searches), 200)
        self.assertEqual(self.db.data, {})
        for system in b.SYSTEMS:
            subset = [r for r in rows if r["system"] == system]
            self.assertEqual(b.metrics(subset), dict(accuracy=(13, 100), known=(0, 87),
                updates=(0, 50), abstention=(13, 13), unsupported=(0, 13)))
        with redirect_stdout(io.StringIO()):
            b.summarize(rows)

    def test_scoring_uses_one_definition_of_abstention(self):
        for text in ["UNKNOWN", "unknown.", " 'Unknown' ", '"UNKNOWN".', "`unknown`"]:
            self.assertEqual(b.score_answer(text, None), 1)
        for text in ["", "probably unknown", "not sure"]:
            self.assertEqual(b.score_answer(text, None), 0)
        self.assertEqual(b.score_answer("Data  scientist!", "data scientist"), 1)

    def test_contexts_differ_as_designed(self):
        path = self.execute()
        rows = b.read_csv(path, 1)
        for row in rows:
            if row["system"] == "baseline":
                self.assertEqual(row["retrieved_count"], 0)
            if row["system"] == "version_1":
                self.assertEqual(row["retrieved_count"], 5)
                self.assertIn("Stockholm", row["context"])
                self.assertIn("Python", row["context"])
            if row["system"] == "version_2":
                self.assertIn("Hyderabad", row["context"])
                self.assertNotIn("Stockholm", row["context"])
                self.assertNotIn("Python", row["context"])

    def test_reject_missing_rows_or_changed_score(self):
        path = self.execute()
        with path.open(newline="", encoding="utf-8") as f:
            original = list(csv.DictReader(f))
        for broken in [original[:-1], original+[original[0]],
                       [dict(original[0], correct=1)]+original[1:],
                       [dict(original[0], total_ms="nan")]+original[1:],
                       [dict(original[0], expected="unknown")]+original[1:]]:
            with path.open("w", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=b.FIELDS)
                writer.writeheader()
                writer.writerows(broken)
            with self.assertRaises(ValueError):
                b.read_csv(path, 1)

    def test_cleanup_on_generation_error(self):
        self.db.add("unrelated", user_id="demo_user", infer=False)

        def fail(**kwargs):
            if len(kwargs["messages"]) == 1:
                return reply("READY")
            raise RuntimeError("Generation failed")

        with self.assertRaises(RuntimeError), redirect_stdout(io.StringIO()):
            b.run(self.db, 1, self.directory, fail)
        self.assertEqual([r["user_id"] for r in self.db.data.values()], ["demo_user"])

    def test_multiple_runs_use_separate_outputs(self):
        self.assertNotEqual(self.execute(), self.execute())

    def test_invalid_profile_count(self):
        for n in (0, 26):
            with self.assertRaises(ValueError):
                self.execute(n)
