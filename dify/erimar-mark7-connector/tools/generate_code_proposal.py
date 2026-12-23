from collections.abc import Generator
from typing import Any
from dify_plugin import Tool
from dify_plugin.entities.tool import ToolInvokeMessage
from tools.http_client import call_code_proposal

class GenerateCodeProposalTool(Tool):
    def _invoke(self, tool_parameters: dict[str, Any]) -> Generator[ToolInvokeMessage, None, None]:
        credentials = self.runtime.credentials
        try:
            result = call_code_proposal(
                credentials.get("ai_api_base_url", ""),
                credentials.get("ai_api_token", ""),
                tool_parameters.get("prompt", ""),
                tool_parameters.get("context", ""),
                tool_parameters.get("language", "javascript"),
            )
        except ValueError as exc:
            yield self.create_text_message("App 7 Groq code proposal unavailable: " + str(exc))
            return
        yield self.create_json_message(result)
