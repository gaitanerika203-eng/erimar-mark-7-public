# ERIMAR MARK 7 Dify Connector — Privacy

The plugin sends only the inputs required by the selected tool to the HTTPS service origins configured by the installing Dify workspace.

- Health check sends no prompt content to the configured planning API.
- Capability listing is generated locally by the plugin; no network request is made.
- Project planning sends the supplied goal and project kind to the configured MARK 7 planning API with its separate planning Bearer token.
- AI status sends no prompt and no bearer token to the configured App 7 status endpoint.
- Code proposals send the supplied prompt, optional code context and language to App 7's AI endpoint with a separate App 7 Bearer token. When enabled, App 7 forwards the request to Groq. The Groq provider key is not stored in Dify.

The plugin does not itself persist prompts, maintain customer databases, write files, execute commands, access Git, invoke Codex, deploy or make payments. Dify, the configured API hosts and Groq may apply their own logging and retention policies. The operator should review those policies before using non-test data.

Do not send passwords, API keys, personal customer data, medical information, payment data or other sensitive content in tool inputs. Use only public HTTPS origins authorized by the workspace owner. The Dify host/operator must enforce private-network egress restrictions and protect against DNS rebinding.
