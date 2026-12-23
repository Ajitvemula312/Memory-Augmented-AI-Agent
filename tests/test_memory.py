import io
import json
import unittest
from contextlib import redirect_stdout
from unittest.mock import Mock, patch

from fakes import InMemory, reply
from memory_agent import Agent
from memory_agent.profile import parse_slot
from memory_agent.runtime import COLLECTIONS, config_for
from memory_agent.temporary import cleanup_temporary


class TestAgent(unittest.TestCase):
    def setUp(self):
        self.db = InMemory()
        self.generate = Mock(return_value=reply("London"))
        self.a = Agent(self.db, "a", self.generate)
        self.b = Agent(self.db, "b", self.generate)

    def test_insert_update_dedup_forget(self):
        self.assertEqual(self.a.upsert("name", "Alex"), "ADD")
        old = self.a.records()[0]["id"]
        self.assertEqual(self.a.upsert("name", "alex"), "NONE")
        self.assertEqual(self.a.upsert("name", "Reed"), "UPDATE")
        self.assertEqual(self.a.records()[0]["id"], old)
        self.assertEqual(self.a.forget("name"), "DELETE")
        self.assertEqual(self.a.forget("name"), "NONE")

    def test_persistence_across_instances(self):
        self.a.upsert("name", "Alex")
        self.assertIn("Alex", Agent(self.db, "a").retrieve("name"))

    def test_isolation(self):
        self.a.upsert("location", "Paris")
        self.b.upsert("location", "London")
        self.a.upsert("location", "Tokyo")
        self.assertNotIn("Tokyo", self.b.retrieve("location"))
        self.a.forget("location")
        self.assertIn("London", self.b.retrieve("location"))

    def test_filter_violation_stops_writes(self):
        self.b.upsert("name", "Morgan")
        self.db.get_all = Mock(return_value={"results": self.b.records()})
        with self.assertRaises(RuntimeError):
            self.a.forget("name")
        self.assertEqual(len(self.db.data), 1)

    def test_invalid_response_is_not_an_empty_profile(self):
        for data in ({}, {"results": None}, {"results": [], "has_more": True}):
            self.db.get_all = Mock(return_value=data)
            with self.assertRaises(RuntimeError):
                self.a.upsert("name", "Alex")

    def test_failed_update_retains_duplicates(self):
        for city in ("Rome", "London"):
            self.a.add(f"The user's current location is {city}.")
        self.db.update = Mock()
        with self.assertRaises(RuntimeError):
            self.a.upsert("location", "Paris")
        self.assertEqual(len(self.a.records()), 2)

    def test_correct_duplicate_is_preserved(self):
        self.a.add("The user's name is Alex.")
        self.a.add("The user's name is Blaire.")
        self.a.upsert("name", "Alex")
        self.assertEqual(len(self.a.records()), 1)
        self.assertIn("Alex", self.a.retrieve("name"))

    def test_delete_must_be_verified(self):
        self.a.upsert("language", "Go")
        self.db.delete = Mock()
        with self.assertRaises(RuntimeError):
            self.a.forget("language")

    def test_questions_are_read_only(self):
        for text in ("Where do I live", "My name is Morgan?", "What is my occupation?",
                     "Tell me where I live", "Am I in Paris"):
            self.assertEqual(self.a.extract(text), ([], "question"))
        self.generate.assert_not_called()

    def test_parsing(self):
        self.assertEqual(parse_slot("I moved from London to Berlin."), ("location", "Berlin"))
        self.assertEqual(parse_slot("I now work as an engineer."), ("occupation", "engineer"))
        self.assertEqual(parse_slot("My favorite programming language is C++."), ("language", "C++"))
        for text in ("I live in Oslo and I work as a nurse.", "My name is null", "My name is not Bob"):
            self.assertIsNone(parse_slot(text))

    def test_chat_returns_results_without_printing_facts(self):
        output = io.StringIO()
        with redirect_stdout(output):
            r = self.a.chat("I live in London.")
            q = self.a.chat("Where do I live?")
        self.assertEqual(r["actions"], {"location": "ADD"})
        self.assertEqual(q["answer"], "London")
        self.assertFalse(q["actions"])
        self.assertFalse(output.getvalue())
        self.assertIn("London", self.generate.call_args.kwargs["messages"][1]["content"])

    def test_unsupported_or_malformed_llm_output(self):
        for content in ("BAD", "null", "{}", '{"facts":"oops"}', '{"facts":[2, "The user lives in London."]}'):
            self.generate.return_value = reply(content)
            self.assertEqual(self.a.extract("I am based in Rome")[0], [])

    def test_llm_may_not_overwrite(self):
        self.a.upsert("location", "Rome")
        self.generate.return_value = reply(json.dumps({"facts": ["The user lives in London."]}))
        facts, src = self.a.extract("I am based in London")
        self.assertTrue(facts)
        self.assertEqual(self.a.store(facts, src), {"location": "NONE"})
        self.assertIn("Rome", self.a.retrieve("location"))

    def test_two_llm_values_in_one_field_are_skipped(self):
        self.generate.return_value = reply(json.dumps({"facts": ["I live in Paris", "I live in Rome"]}))
        self.assertFalse(self.a.extract("I travel between Paris and Rome")[0])

    def test_empty_id_or_value(self):
        with self.assertRaises(ValueError):
            Agent(self.db, "")
        with self.assertRaises(ValueError):
            self.a.upsert("name", " ")
        with self.assertRaises(AttributeError):
            self.a.user_id = "b"

    def test_collection_separation(self):
        self.assertEqual(len(COLLECTIONS), len(set(COLLECTIONS.values())))
        config_for("benchmark")["vector_store"]["config"]["host"] = "localhost"
        self.assertEqual(config_for("demo")["vector_store"]["config"]["host"], "127.0.0.1")

    def test_no_reset_of_demo(self):
        with self.assertRaises(ValueError):
            cleanup_temporary(self.db, ["demo_user"])

    def test_isolation_and_smoke_runners(self):
        import isolation_test, local_memory_test
        with patch.object(isolation_test, "open_memory", return_value=self.db), \
             patch.object(local_memory_test, "open_memory", return_value=self.db), \
             redirect_stdout(io.StringIO()):
            self.assertEqual(isolation_test.main(), 0)
            local_memory_test.main()
        self.assertEqual(self.db.data, {})

    def test_negated_or_hypothetical_message(self):
        for t in ("I live in Rome if I get the offer", "I no longer live in Rome", "My name is not Sky."):
            self.assertFalse(self.a.extract(t)[0])
        self.generate.assert_not_called()

    def test_simulated_chat_lifecycle(self):
        self.a.chat("I live in Helsinki.")
        self.a.chat("I moved from Helsinki to Paris.")
        r = self.a.chat("Where do I live?")
        prompt = json.loads(self.generate.call_args.kwargs["messages"][-1]["content"])
        self.assertEqual(prompt["profile"], "The user's current location is Paris.")
        self.assertEqual(r["source"], "question")
        self.a.forget("location")
        self.a.chat("Where do I live?")
        last = json.loads(self.generate.call_args.kwargs["messages"][-1]["content"])
        self.assertEqual(last["profile"], "")
