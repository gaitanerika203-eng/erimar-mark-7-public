from typing import Any
from dify_plugin import ToolProvider
from tools.http_client import checked_url

class ErimarMark7Provider(ToolProvider):
    def _validate_credentials(self, credentials: dict[str, Any]) -> None:
        checked_url(credentials.get("api_base_url", ""))

        token = credentials.get("api_token", "")
        if not isinstance(token, str) or len(token) < 32 or len(token) > 4096:
            raise ValueError("A planning API bearer token of at least 32 characters is required")

        ai_url = credentials.get("ai_api_base_url", "")
        ai_token = credentials.get("ai_api_token", "")
        if ai_url:
            checked_url(ai_url)
        if ai_token and (not isinstance(ai_token, str) or len(ai_token) < 32 or len(ai_token) > 4096):
            raise ValueError("An App 7 AI bearer token of at least 32 characters is required")
        if ai_token and not ai_url:
            raise ValueError("An App 7 AI API base URL is required when an AI token is configured")
