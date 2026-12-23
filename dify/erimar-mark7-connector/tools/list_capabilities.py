from collections.abc import Generator
from typing import Any
from dify_plugin import Tool
from dify_plugin.entities.tool import ToolInvokeMessage
from tools.http_client import list_capabilities

class ListCapabilitiesTool(Tool):
    def _invoke(self, tool_parameters: dict[str, Any]) -> Generator[ToolInvokeMessage, None, None]:
        credentials = self.runtime.credentials
        try:
            result = list_capabilities(credentials.get("api_base_url", ""), credentials.get("api_token", ""))
        except ValueError as exc:
            yield self.create_text_message("MARK 7 capability lookup unavailable: " + str(exc))
            return
        yield self.create_json_message(result)
