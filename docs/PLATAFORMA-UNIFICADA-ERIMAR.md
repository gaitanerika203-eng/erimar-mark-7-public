# ERIMAR APP 7 — paridad de capacidades con ERIMAR VITRINA

**Estado:** contrato de integración y evolución. App 7 conserva su repositorio público y la separación de seguridad; no se publican secretos ni datos privados de Vitrina.

## Rol de App 7

App 7 es la fábrica de aplicaciones y proyectos de ERIMAR. Vitrina es la plataforma de comercio. Ambas deben ofrecer una experiencia de IA y autogestión de alto nivel equivalente, mientras cada una conserva su especialidad.

- App 7: idea → especificación → arquitectura → proyecto → código → sandbox → pruebas → vista previa → exportación.
- Vitrina: tienda → catálogo → inventario → páginas → agentes comerciales → pedidos → marketing.
- MAREB/OMNI: coordinación y política común.
- Dify: agentes y herramientas.
- BookStack: conocimiento aprobado.
- Ollama/Qwen: modelos locales si el hardware lo permite.
- ComfyUI: producción visual en workflows permitidos.

## Estado que no debe confundirse con el objetivo

La versión pública actual declara:
- API de planificación en modo plan-only.
- Adaptador de asistencia de código con Groq, desactivado por defecto.
- Telemetría en memoria del proceso.
- Sin base multiusuario, sin workspace persistente, sin worker MCP real, sin escritura de archivos, ejecución de comandos ni despliegue.
- La ruta BookStack del PR #17 es un relay de búsqueda de solo lectura; no habilita por sí misma el agente de construcción.

Por tanto, la paridad descrita aquí es un objetivo de integración; no se declara terminada por añadir este documento.

## Capacidades comunes para igualar a Vitrina

App 7 debe incorporar de forma gradual:
1. Identidad y aislamiento por propietario.
2. Chat de agente con Dify Function Calling y ReAct.
3. Memoria persistente por proyecto y checkpoints recuperables.
4. Archivos y artefactos versionados con hashes.
5. Cola de tareas durable, reintentos idempotentes y estado visible.
6. Workspace de código aislado con herramientas allowlist.
7. Typecheck, suite de pruebas, compilación y reporte de evidencias.
8. Diagnóstico de conectores, modelos y workers.
9. Vista previa privada, exportación portable y rollback.
10. Panel de aprobaciones y auditoría igual de completo al de Vitrina.

## Identidad y frontera de seguridad

- Las llamadas privadas entran por el gateway autenticado de ERIMAR.
- Firebase ID token se valida en el servicio destino. No confiar en UID enviado en JSON ni inferido por el agente.
- Owner, projectId y permisos se derivan o verifican en servidor.
- Aislar filesystem, artefactos, tareas y memoria por propietario/proyecto.
- El repositorio público nunca recibe secretos Dify, BookStack, Groq, hosting ni credenciales de Vitrina.
- No exponer proxy de URLs arbitrarias, shell del host, acceso libre a Git privado o endpoints administrativos.
- No reutilizar la autorización de EL FARO DEL ALMA para usuarios de App 7 o Vitrina.

## Autogestión con niveles de autonomía

| Nivel | Capacidad | Automatización permitida |
|---|---|---|
| A0 | Health, conectores, métricas, versiones | Automática |
| A1 | Plan de proyecto, análisis de fallos, checklist de reparación | Automática |
| A2 | Escritura y pruebas dentro de sandbox efímero/aislado, con límites de recursos | Automática dentro del sandbox |
| A3 | Guardar versión del proyecto del propietario, importar artefactos, modificar recursos existentes | Aprobación del propietario |
| A4 | Push/merge, dominio, despliegue público, permisos, secretos, pagos, borrado o acciones externas | Aprobación explícita separada |

La autonomía debe ser recuperable: cada tarea tiene identificador, propietario verificado, checkpoint, intentos, resultado, hash de artefactos y causa de fallo. Los reinicios no deben borrar el estado. No crear un segundo servidor OMNI; reutilizar MAREB/Render/Ubuntu existente.

## Contratos de API previstos

Los identificadores siguientes describen capacidades futuras, no endpoints activos por el mero hecho de aparecer aquí.

- `mark7.app.plan`
- `mark7.project.create`
- `mark7.project.inspect`
- `mark7.code.propose`
- `mark7.build.run_sandbox`
- `mark7.test.run_sandbox`
- `mark7.preview.create`
- `mark7.artifact.list`
- `mark7.artifact.verify`
- `mark7.export.create`
- `erimar.health.read`
- `erimar.task.status`
- `erimar.task.resume`
- `erimar.proposal.create`

Las herramientas se publican como endpoints privados autenticados o como acciones de Dify que llaman a esos endpoints. No deben permitir al modelo proporcionar un filesystem path arbitrario, URL de destino, token, propietario o comando de shell.

## Integración con Vitrina

- Vitrina puede solicitar a App 7 crear un proyecto de página/tema como artefacto y luego importar una versión aprobada.
- App 7 puede solicitar a Vitrina datos de tienda únicamente mediante herramientas de lectura/propuesta con autorización del mismo propietario.
- Las dos aplicaciones comparten conversación, tareas y artefactos por referencias controladas, no mediante acceso directo a la base de datos de la otra.
- Vitrina nunca recibe un deploy de App 7 automáticamente; solo una vista previa/paquete que el propietario puede revisar.
- App 7 nunca escribe catálogo ni pedidos directamente; llama a las APIs de Vitrina mediante la sesión validada.

## Dify, conocimiento y multimedia

- El PR #17 de App 7 agrega un relay de BookStack para consultas públicas de solo lectura mediante ERIMAR STYLE. Mantener tokens separados para cada consumidor.
- Las herramientas BookStack de creación/actualización quedan fuera del agente inicial.
- Function Calling para operaciones estructuradas; ReAct para diagnósticos y secuencias de herramientas.
- Ollama/Qwen como ruta local; ComfyUI como workflow visual fijo.
- Vídeo local solo después de confirmar recursos de GPU/RAM; servicios cloud de pago apagados hasta aprobación.
- No mostrar un estado «conectado» solo por detectar una variable: exigir comprobación real.

## Evidencia y criterios de aceptación

1. Tests de aislamiento multiusuario y rechazo de UID manipulado.
2. Dos proyectos concurrentes sin cruce de archivos ni memoria.
3. Reinicio de worker con reanudación desde checkpoint.
4. Build reproducible del mismo commit y hashes de artefactos.
5. Rechazo de shell, path traversal, URLs arbitrarias y credenciales en el prompt.
6. Dify/BookStack fallidos no bloquean proyectos ni Vitrina.
7. Aprobación necesaria para publicar, hacer push, cambiar secretos o gastar.
8. Prueba E2E de App 7 creando un proyecto y entregándolo a Vitrina como vista previa privada.
9. Prueba E2E de Vitrina solicitando una página a App 7, revisando artefacto y aprobando la importación.
10. La matriz de capacidades compartida se pasa en ambas aplicaciones.

## Costos y operación

- Priorizar el runtime existente y modelos locales cuando sean viables.
- Groq usa solo la configuración ya autorizada; no añadir cuotas artificiales ni activar facturación.
- No arrancar workers o despliegues cloud de pago sin autorización.
- Guardar los trabajos en MongoDB/NEXUS o el store persistente autorizado, no solo en arrays de proceso.

## Los tres pilares de ERIMAR: Groq, Codex y MAREB

- **Groq — motor de inferencia.** El asistente de App 7 genera propuestas de código con openai/gpt-oss-120b cuando la función, el token privado, la clave de Groq y la confirmación del nivel gratuito están habilitados. No se permite fallback pagado.
- **Codex — agente de ingeniería.** La ruta documentada hoy es Codex CLI/SDK administrado por el operador en un entorno de desarrollo y puede usar Groq como proveedor personalizado. No existe todavía un worker Codex persistente conectado al servidor público de App 7; por tanto, el endpoint no puede afirmar que edita archivos, ejecuta comandos o crea commits.
- **MAREB — control y coordinación.** App 7 se conecta inicialmente a STYLE mediante el relay de BookStack de solo lectura del PR #17. Que el relay esté configurado no prueba que Dify responda y no habilita acciones de escritura ni un coordinador de tareas remoto.

GET /api/ai/status reporta estos tres pilares por separado. configured-unverified significa que existen los ajustes mínimos, no que se haya completado una llamada real. La API pública sigue siendo plan-only y el asistente Groq sigue siendo proposal-only hasta que un worker aislado, almacenamiento por propietario y pruebas E2E sean implementados.
