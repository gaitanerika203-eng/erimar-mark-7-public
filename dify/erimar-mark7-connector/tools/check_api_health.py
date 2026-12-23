from collections.abc import Generator
from typing import Any
from dify_plugin import Tool
from dify_plugin.entities.tool import ToolInvokeMessage
from tools.http_client import check_api_health

class CheckApiHealthTool(Tool):
    def _invoke(self, tool_parameters: dict[str, Any]) -> Generator[ToolInvokeMessage, None, None]:
        try:
            result = check_api_health(self.runtime.credentials.get("api_base_url", ""))
        except ValueError as exc:
            yield self.create_text_message("MARK 7 health check unavailable: " + str(exc))
            return
        yield self.create_json_message(result)
