# ERIMAR MARK 7 — Groq + Codex para programación

## Configuración elegida

App 7 utiliza únicamente **Groq** como proveedor externo del asistente y **Codex** como agente de ingeniería en el entorno de desarrollo conectado al repositorio. OpenRouter y Google no forman parte de este flujo.

| Componente | Función | Modelo/ruta |
|---|---|---|
| App 7 Coding Assistant | Genera propuestas de código por API asíncrona | `openai/gpt-oss-120b` vía Groq |
| Codex CLI / SDK | Lee el repositorio, ejecuta pruebas y puede editar el workspace con los permisos configurados | `openai/gpt-oss-120b` vía proveedor Groq personalizado |
| App 7 API token | Protege las rutas privadas del asistente | `MARK7_AI_API_TOKEN`; no autentica con Groq |

El asistente web usa `await generateText(...)` mediante `ai` y `@ai-sdk/groq`, fijado directamente a Groq. No usa AI Gateway ni un router multi-proveedor.

## Variables necesarias en el servidor de App 7

```dotenv
MARK7_AI_ENABLED=false
MARK7_AI_API_TOKEN=REPLACE_WITH_A_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS
GROQ_API_KEY=REPLACE_WITH_YOUR_GROQ_API_KEY
MARK7_AI_GROQ_FREE_TIER_CONFIRMED=false
```

- `MARK7_AI_ENABLED=true` enciende la funcionalidad de App 7.
- `MARK7_AI_API_TOKEN` es un secreto aleatorio propio de MARK 7, de al menos 32 caracteres. El valor de ejemplo no es una clave válida para producción.
- `GROQ_API_KEY` es la credencial que autoriza las llamadas al proveedor Groq.
- `MARK7_AI_GROQ_FREE_TIER_CONFIRMED=true` es una confirmación del operador de que revisó el plan y los límites actuales de la organización Groq. El servidor no puede verificar por sí mismo el plan de facturación ni imponer un bloqueo de cobro.

**Las dos variables MARK7 que se muestran en el ejemplo del usuario no bastan por sí solas para llamar a Groq:** falta `GROQ_API_KEY`. Para la configuración gratuita-first también debe confirmarse el nivel Free de la organización. Las claves se guardan únicamente en el gestor de secretos de Vercel/host, nunca en el navegador, Git ni el chat.

## Free tier y costes

Groq publica límites por organización y modelo, y también publica precios por millón de tokens para el uso de Developer. El modelo GPT-OSS 120B aparece con precio de Developer de $0.33 por millón de tokens de entrada y $0.71 por millón de tokens de salida en su página de modelo. El nivel Free tiene límites de uso distintos. Mantén la organización en Free, revisa la página Limits/Billing de tu cuenta y no habilites Developer ni agregues un método de pago para este objetivo de $0. Si el panel de Groq no confirma que la cuenta tiene uso gratuito disponible, deja `MARK7_AI_ENABLED=false` o la confirmación `MARK7_AI_GROQ_FREE_TIER_CONFIRMED=false`.

La variable de confirmación es solo una salvaguarda de configuración; no es un tope financiero ni sustituye los controles de la cuenta Groq. No se añade fallback a proveedores de pago ni reintentos automáticos.

## Rutas App 7

- `GET /api/ai/status`: informa si la ruta Groq está configurada, sin revelar secretos.
- `POST /api/ai/code-assist`: recibe `{ "prompt": "...", "context": "...", "language": "javascript" }` con `Authorization: Bearer <MARK7_AI_API_TOKEN>`.
- `GET /api/ai/code-assist`: devuelve `405` y `Allow: POST`.

La salida del endpoint es una propuesta de código (`mode: code-proposal-only`). No edita archivos, no ejecuta comandos, no crea commits ni despliega.

## Configurar Codex para utilizar el mismo Groq

El Codex CLI/SDK admite un proveedor personalizado. Groq publica una Responses API compatible con OpenAI y GPT-OSS 120B admite herramientas. El ejemplo siguiente es para **Codex CLI/SDK local**, no para el Codex Cloud del navegador. Añade el bloque en el archivo de configuración del usuario `~/.codex/config.toml` (no en `.codex/config.toml` del repositorio, porque los ajustes de proveedor son locales al usuario):

```toml
model = "openai/gpt-oss-120b"
model_provider = "groq"
approval_policy = "on-request"
sandbox_mode = "workspace-write"

[model_providers.groq]
name = "Groq"
base_url = "https://api.groq.com/openai/v1"
env_key = "GROQ_API_KEY"
wire_api = "responses"
requires_openai_auth = false
supports_websockets = false
```

En la terminal donde se ejecuta Codex, configura la variable sin pegarla en el chat:

PowerShell:
```powershell
$env:GROQ_API_KEY = "[tu clave de Groq]"
codex
```

Linux/macOS:
```bash
export GROQ_API_KEY="[tu clave de Groq]"
codex
```

Después abre el repositorio `gaitanerika203-eng/erimar-mark-7-public` desde Codex. El flujo correcto es: Codex lee `AGENTS.md`, inspecciona el repositorio, propone o realiza cambios en una rama, ejecuta tests y deja un PR para revisión. La autorización para editar y ejecutar depende del sandbox y de las confirmaciones que muestre Codex.

**Límite de integración:** esta configuración hace que el Codex CLI/SDK local use Groq como proveedor de modelo. No crea por sí sola un proceso Codex permanente dentro de Vercel. Para que App 7 invoque Codex directamente desde un botón/endpoint haría falta un worker persistente con Codex instalado, autenticado y aislado, más una conexión segura desde App 7. Ese worker no está incluido ni conectado todavía.

## Pruebas

En Node 22.x:

```bash
npm ci
npm test
node --test server/mark7-plan-api/test/*.test.cjs
python -m unittest discover -s dify/erimar-mark7-connector -p 'test_*.py' -v
npm audit
```

Las pruebas mockean la respuesta de Groq: no consumen cuota. Una prueba real necesita la clave privada en el host y una cuenta Groq Free disponible. No envíes claves en prompts ni registres sus valores en logs.


## Conexión privada de propuestas de ERIMAR Vitrina

App 7 sirve propuestas y respuestas de texto a ERIMAR Vitrina mediante POST /api/ai/proposal.
La llamada es servidor-a-servidor y usa una credencial exclusiva de Vitrina. El navegador no recibe el token ni la clave Groq.

Cuerpo permitido: task, prompt, context, language y application_instructions.
Tareas admitidas: marketing, analysis, content, code y assistant. No hay herramientas,
acciones externas, escrituras de repositorio ni ejecución de comandos.

Mantén desactivado hasta configurar las credenciales y comprobar el plan Free:
- MARK7_AI_ENABLED=true
- MARK7_AI_VITRINA_ENABLED=true
- MARK7_AI_API_TOKEN: token general separado para las demás rutas privadas de App 7.
- MARK7_AI_VITRINA_TOKEN: token aleatorio exclusivo de Vitrina, mínimo 32 caracteres.
- GROQ_API_KEY: clave Groq guardada únicamente en App 7.
- MARK7_AI_GROQ_FREE_TIER_CONFIRMED=true: atestación del operador después de revisar el plan Free y sus límites.

En el proyecto Vercel de Vitrina configura ERIMAR_APP7_GROQ_ENABLED=true y
ERIMAR_APP7_GROQ_TOKEN con el mismo secreto que MARK7_AI_VITRINA_TOKEN.
No reutilices el token general MARK7_AI_API_TOKEN, ni el de BookStack/Dify, ni secretos de ERIMAR STYLE.

GET /api/ai/status informa vitrinaAuthConfigured y vitrinaProposalEnabled sin revelar el valor del token.
Vitrina solo considera Groq disponible cuando provider.available=true y vitrinaProposalEnabled=true.
La confirmación Free es una salvaguarda operativa, no un bloqueo financiero verificable;
no cambies el plan ni agregues método de pago.