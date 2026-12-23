from collections.abc import Generator
from typing import Any
from dify_plugin import Tool
from dify_plugin.entities.tool import ToolInvokeMessage
from tools.http_client import get_ai_status

class GetAiStatusTool(Tool):
    def _invoke(self, tool_parameters: dict[str, Any]) -> Generator[ToolInvokeMessage, None, None]:
        credentials = self.runtime.credentials
        try:
            result = get_ai_status(credentials.get("ai_api_base_url", ""))
        except ValueError as exc:
            yield self.create_text_message("App 7 AI status unavailable: " + str(exc))
            return
        yield self.create_json_message(result)
