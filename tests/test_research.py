import json
import unittest

from fakes import reply
from memory_agent.research import compare, retrieve


class ResearchTests(unittest.TestCase):
    def setUp(self):
        self.book = {"format": "recall-notes-1", "sources": [
            {"id": "S3", "rev": 2, "title": "Fog", "sample": True,
             "body": "Setup: Controlled fog.\nAccuracy rose from 51% to 71%. Accuracy held at 71%."},
            {"id": "S8", "rev": 1, "title": "Rain", "body": "Accuracy fell from 61% to 55%."},
            {"id": "S9", "title": "Holdout", "body": "Accuracy is unknown.", "enabled": False},
        ]}

    def test_diversity_and_exact_quotes(self):
        hits = retrieve(self.book, "Compare accuracy")
        self.assertEqual({d["source"] for d in hits[:2]}, {"S3", "S8"})
        self.assertTrue(all(d["source"] != "S9" for d in hits))
        self.assertEqual(len(set(d["id"] for d in hits)), len(hits))
        for d in hits:
            source = next(s for s in self.book["sources"] if s["id"] == d["source"])
            self.assertIn(d["quote"], source["body"].splitlines()[d["line"]-1])
            self.assertEqual(d["revision"], source["rev"])

    def test_explicit_scope(self):
        hits = retrieve(self.book, "Compare S8 on accuracy")
        self.assertEqual([d["source"] for d in hits], ["S8"])
        with self.assertRaises(ValueError):
            retrieve(self.book, "Compare S3 and S9")

    def test_no_model_invocation(self):
        def fail(**kwargs):
            self.fail("Called model without evidence or in offline mode")

        for query in ("What about glaciers?", "Compare accuracy under snowfall", "Compare mortality in fog"):
            self.assertEqual(compare(self.book, query, generate=fail)["status"], "no_match")
        result = compare(self.book, "Compare accuracy", offline=True, generate=fail)
        self.assertEqual(result["status"], "extracts")

    def test_invalid_input(self):
        for sources in ([], [None], self.book["sources"] * 2, [{"title": "A", "body": " "}],
                        [{"title": "A", "body": "text", "enabled": "false"}]):
            with self.assertRaises(ValueError):
                retrieve(dict(self.book, sources=sources), "Compare the findings")

    def test_model_cannot_assign_arbitrary_citations_or_invent_figures(self):
        def generate(**kwargs):
            prompt = json.loads(kwargs["messages"][1]["content"])
            self.assertNotIn("Holdout", str(prompt))
            self.assertIn("format", kwargs)
            ref = next(d["id"] for d in prompt["passages"] if d["source"] == "S8")
            return reply(json.dumps({"claims": [
                {"text": "Accuracy fell to 55%.", "evidence": [ref]},
                {"text": "Accuracy hit 100%.", "evidence": [ref]},
                {"text": "Information", "evidence": ["made-up"]},
                {"text": "More [S1]", "evidence": [ref]},
                {"text": "Extra", "evidence": []}
            ]}))

        result = compare(self.book, "Compare accuracy", generate=generate)
        self.assertEqual(result["status"], "draft")
        self.assertEqual(result["claims"], [{"text": "Accuracy fell to 55%.", "evidence": ["S8.L1.P1"]}])

    def test_empty_or_malformed_answer_keeps_evidence(self):
        for raw in ("free text", "[]", '{"claims":[null,{}]}', '{"claims":[]}'):
            result = compare(self.book, "Compare accuracy", generate=lambda **kwargs: reply(raw))
            self.assertEqual(result["status"], "no_supported_draft")
            self.assertTrue(result["evidence"])
            self.assertEqual(result["claims"], [])
