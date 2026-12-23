import json
import unittest
from unittest.mock import patch, MagicMock
from tools.http_client import (
    checked_url, call_plan, check_api_health, list_capabilities,
    get_ai_status, call_code_proposal
)


class ConnectorTests(unittest.TestCase):
    def test_public_https(self):
        self.assertEqual(checked_url("https://api.sample.org"), "https://api.sample.org")

    def test_reject_http_and_private(self):
        for url in [
            "http://api.sample.org", "https://localhost", "https://127.0.0.1",
            "https://10.0.0.2", "https://api.internal", "https://api.sample.org:8080",
            "https://admin:pass@api.sample.org"
        ]:
            with self.subTest(url=url), self.assertRaises(ValueError):
                checked_url(url)

    def test_planning_token_must_be_32_characters(self):
        with self.assertRaises(ValueError):
            call_plan("https://api.sample.org", "too-short", "Create store", "ecommerce")

    def test_goal_limit(self):
        with self.assertRaises(ValueError):
            call_plan("https://api.sample.org", "t" * 32, "x" * 501)

    @patch("tools.http_client.urllib.request.build_opener")
    def test_sends_bearer_to_planning_api(self, make_opener):
        response = MagicMock()
        response.status = 200
        response.read.return_value = json.dumps({
            "mode": "plan-only", "requires_human_approval": True, "goal": "Create store"
        }).encode()
        make_opener.return_value.open.return_value.__enter__.return_value = response
        result = call_plan("https://api.sample.org", "t" * 32, "Create store", "ecommerce")
        req = make_opener.return_value.open.call_args.args[0]
        self.assertEqual(req.full_url, "https://api.sample.org/api/plan")
        self.assertEqual(req.get_header("Authorization"), "Bearer " + "t" * 32)
        self.assertEqual(json.loads(req.data), {"goal": "Create store", "kind": "ecommerce"})
        self.assertEqual(result["mode"], "plan-only")

    @patch("tools.http_client.urllib.request.build_opener")
    def test_health_check_is_read_only(self, make_opener):
        response = MagicMock()
        response.status = 200
        response.read.return_value = b'{"ok":true,"service":"mark7-plan-api","mode":"plan-only"}'
        make_opener.return_value.open.return_value.__enter__.return_value = response
        result = check_api_health("https://api.sample.org")
        req = make_opener.return_value.open.call_args.args[0]
        self.assertEqual(req.get_method(), "GET")
        self.assertEqual(req.full_url, "https://api.sample.org/api/health")
        self.assertTrue(result["ok"])

    def test_list_capabilities_is_bounded(self):
        result = list_capabilities("https://api.sample.org", "p" * 32)
        self.assertIn("plan_project", [x["name"] for x in result["available_tools"]])
        self.assertFalse(result["safety"]["repository_writes"])
        self.assertFalse(result["safety"]["command_execution"])
        self.assertFalse(result["safety"]["codex_worker"])

    @patch("tools.http_client.urllib.request.build_opener")
    def test_ai_status_is_read_only_and_requires_groq_contract(self, make_opener):
        response = MagicMock()
        response.status = 200
        response.read.return_value = b'{"enabled":false,"provider":{"id":"groq","available":false},"mode":"code-proposal-only"}'
        make_opener.return_value.open.return_value.__enter__.return_value = response
        result = get_ai_status("https://app7.sample.org")
        req = make_opener.return_value.open.call_args.args[0]
        self.assertEqual(req.get_method(), "GET")
        self.assertEqual(req.full_url, "https://app7.sample.org/api/ai/status")
        self.assertEqual(result["provider"]["id"], "groq")

    @patch("tools.http_client.urllib.request.build_opener")
    def test_code_proposal_uses_separate_ai_token_and_is_proposal_only(self, make_opener):
        response = MagicMock()
        response.status = 200
        response.read.return_value = json.dumps({
            "ok": True, "provider": "groq", "model": "openai/gpt-oss-120b",
            "mode": "code-proposal-only", "proposal": "Mock code",
            "requires_human_approval": True, "repository_writes": False, "command_execution": False
        }).encode()
        make_opener.return_value.open.return_value.__enter__.return_value = response
        result = call_code_proposal("https://app7.sample.org", "a" * 32, "Create a helper")
        req = make_opener.return_value.open.call_args.args[0]
        self.assertEqual(req.full_url, "https://app7.sample.org/api/ai/code-assist")
        self.assertEqual(req.get_header("Authorization"), "Bearer " + "a" * 32)
        self.assertEqual(result["provider"], "groq")
        self.assertEqual(result["proposal"], "Mock code")
        self.assertFalse(result["repository_writes"])
        self.assertFalse(result["command_execution"])

    def test_code_proposal_requires_separate_ai_token(self):
        with self.assertRaises(ValueError):
            call_code_proposal("https://app7.sample.org", "", "Create helper")

    def test_code_proposal_size_limits(self):
        with self.assertRaises(ValueError):
            call_code_proposal("https://app7.sample.org", "a" * 32, "x" * 4001)


if __name__ == "__main__":
    unittest.main()
