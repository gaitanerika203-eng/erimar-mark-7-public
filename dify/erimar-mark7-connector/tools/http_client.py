"""HTTPS-only client for explicitly configured ERIMAR App 7 APIs."""
import ipaddress
import json
import urllib.error
import urllib.parse
import urllib.request

MAX_RESPONSE_BYTES = 65536
MAX_TOKEN_LENGTH = 4096
ALLOWED_KINDS = {"web-app", "ecommerce", "restaurant", "mobile-app", "api", "automation", "other"}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, msg, headers, newurl):
        raise ValueError("Redirects are disabled")


def checked_url(url: str) -> str:
    if not isinstance(url, str) or len(url) > 512:
        raise ValueError("Invalid API base URL")
    parsed = urllib.parse.urlsplit(url.strip())
    host = (parsed.hostname or "").lower().rstrip(".")
    if parsed.scheme != "https" or not host or parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in ("", "/"):
        raise ValueError("A bare HTTPS API URL is required")
    try:
        port = parsed.port
    except ValueError as exc:
        raise ValueError("Invalid port") from exc
    if port not in (None, 443):
        raise ValueError("Only port 443 is supported")
    if host in ("localhost", "localhost.localdomain") or host.endswith((".local", ".internal", ".localhost", ".test", ".example", ".invalid")):
        raise ValueError("Private hosts forbidden")
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        if not address.is_global:
            raise ValueError("Only public IP addresses supported")
    # The Dify host/operator must also block private-address egress and DNS rebinding.
    return "https://" + host + (":443" if port == 443 else "")


def _request_json(base: str, path: str, *, method: str = "GET", token: str = "", payload: dict | None = None) -> dict:
    base = checked_url(base)
    headers = {"Accept": "application/json"}
    data = None
    if token:
        if not isinstance(token, str) or len(token) < 32 or len(token) > MAX_TOKEN_LENGTH:
            raise ValueError("Configured bearer token must contain 32-4096 characters")
        headers["Authorization"] = "Bearer " + token
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(base + path, data=data, method=method, headers=headers)
    try:
        opener = urllib.request.build_opener(NoRedirect)
        with opener.open(request, timeout=15) as response:
            if response.status < 200 or response.status >= 300:
                raise ValueError("API returned an unsuccessful response")
            body = response.read(MAX_RESPONSE_BYTES + 1)
    except urllib.error.HTTPError as exc:
        if exc.code in (401, 403):
            raise ValueError("API rejected the configured credentials") from exc
        if exc.code == 429:
            raise ValueError("API rate limit reached; retry later") from exc
        if exc.code == 503:
            raise ValueError("API is disabled or not fully configured") from exc
        raise ValueError("API request failed with HTTP " + str(exc.code)) from exc
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ValueError("API unavailable or connection failed") from exc
    if len(body) > MAX_RESPONSE_BYTES:
        raise ValueError("API response too large")
    try:
        result = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError("API returned invalid JSON") from exc
    if not isinstance(result, dict):
        raise ValueError("API returned an invalid response")
    return result


def check_api_health(base: str) -> dict:
    return _request_json(base, "/api/health")


def list_capabilities(base: str, token: str) -> dict:
    # The returned list is defined in the plugin so it does not need another backend endpoint.
    if not isinstance(token, str) or len(token) < 32 or len(token) > MAX_TOKEN_LENGTH:
        raise ValueError("Configured planning API bearer token must contain 32-4096 characters")
    checked_url(base)
    return {
        "service": "ERIMAR MARK 7",
        "available_tools": [
            {"name": "check_api_health", "mode": "read-only"},
            {"name": "list_capabilities", "mode": "read-only"},
            {"name": "plan_project", "mode": "plan-only"},
            {"name": "get_ai_status", "mode": "read-only", "provider": "groq"},
            {"name": "generate_code_proposal", "mode": "code-proposal-only", "provider": "groq"}
        ],
        "safety": {
            "repository_writes": False,
            "command_execution": False,
            "codex_worker": False,
            "deployments": False,
            "payments": False,
            "human_approval_required": True
        }
    }


def call_plan(base: str, token: str, goal: str, kind: str = "web-app") -> dict:
    if not isinstance(goal, str) or not 1 <= len(goal.strip()) <= 500:
        raise ValueError("Goal must have 1-500 characters")
    if not isinstance(kind, str) or kind not in ALLOWED_KINDS:
        raise ValueError("Unsupported project kind")
    result = _request_json(base, "/api/plan", method="POST", token=token, payload={"goal": goal.strip(), "kind": kind})
    if result.get("mode") != "plan-only" or result.get("requires_human_approval") is not True:
        raise ValueError("Planning API response did not satisfy the plan-only contract")
    return result


def get_ai_status(base: str) -> dict:
    result = _request_json(base, "/api/ai/status")
    provider = result.get("provider") or {}
    if provider.get("id") != "groq" or result.get("mode") != "code-proposal-only":
        raise ValueError("App 7 AI endpoint did not report the expected Groq proposal mode")
    return result


def call_code_proposal(base: str, token: str, prompt: str, context: str = "", language: str = "javascript") -> dict:
    if not isinstance(prompt, str) or not 3 <= len(prompt.strip()) <= 4000:
        raise ValueError("Prompt must have 3-4000 characters")
    if not isinstance(context, str) or len(context) > 18000:
        raise ValueError("Context must not exceed 18000 characters")
    if not isinstance(language, str) or not 1 <= len(language) <= 40:
        raise ValueError("Language must have 1-40 characters")
    result = _request_json(base, "/api/ai/code-assist", method="POST", token=token, payload={
        "prompt": prompt.strip(), "context": context, "language": language
    })
    if (result.get("provider") != "groq" or result.get("mode") != "code-proposal-only" or
            result.get("requires_human_approval") is not True or
            result.get("repository_writes") is not False or
            result.get("command_execution") is not False or
            not isinstance(result.get("proposal"), str)):
        raise ValueError("App 7 returned a response outside the code-proposal-only contract")
    return {
        "ok": True,
        "provider": "groq",
        "model": result.get("model", "openai/gpt-oss-120b"),
        "mode": "code-proposal-only",
        "proposal": result["proposal"],
        "requires_human_approval": True,
        "repository_writes": False,
        "command_execution": False
    }
