# Instalar ERIMAR MARK 7 en Dify

Guía para instalar el plugin nativo desde el repositorio público de ERIMAR, sin modificar ni hacer fork de `langgenius/dify`.

## Qué instala

El plugin `erimar_mark7_connector` agrega la herramienta `plan_project` a un workspace de Dify. Envía un objetivo y un tipo de proyecto a una API MARK 7 autorizada y devuelve un plan de referencia.

**Límites actuales:** modo `plan-only`; no ejecuta código, no escribe en Git, no despliega, no cobra, no llama al núcleo privado SOMAX y no da acceso a los espacios de trabajo de terceros. Cada administrador debe proporcionar la URL y el token de su propia instalación MARK 7.

## Requisitos

- Una instancia Dify autohospedada o administrada, con Plugins habilitados y su Plugin Daemon operativo.
- Permiso de administrador del workspace para instalar plugins.
- Un paquete `.difypkg` construido por el workflow oficial de este repositorio.
- Una API MARK 7 HTTPS accesible desde el Plugin Daemon, con token independiente por instalación/tenant y cuotas compartidas configuradas por el operador.

## A. Obtener el paquete desde GitHub

1. Abre [Actions — Build Dify Plugin Package in Cloud](https://github.com/gaitanerika203-eng/erimar-mark-7-public/actions/workflows/dify-package-cloud.yml).
2. Selecciona una ejecución exitosa asociada a la versión que vas a instalar (preferiblemente `main`).
3. Descarga el artifact `erimar-mark7-dify-v0.1.1`.
4. Extrae el archivo `erimar_mark7_connector-0.1.1.difypkg`.

El artifact de Actions tiene retención limitada (actualmente 7 días). Si no existe una ejecución exitosa reciente, ejecuta manualmente el workflow con **Run workflow** desde la rama `main` y espera a que termine correctamente. No instales un artifact de una ejecución fallida.

## B. Instalarlo en tu Dify

1. Entra al workspace de Dify con permisos de administrador.
2. Abre **Plugins**.
3. Selecciona **Install Plugin** y la opción de instalar desde archivo/paquete local (el texto exacto puede variar según la versión).
4. Selecciona `erimar_mark7_connector-0.1.1.difypkg`.
5. Abre la configuración del proveedor **ERIMAR MARK 7** y guarda las credenciales:
   - `api_base_url`: origen HTTPS de tu API MARK 7, sin `/api/plan`.
   - `api_token`: token Bearer exclusivo para esa instalación o tenant.
6. Añade **ERIMAR MARK 7 → plan_project** a un Agent o Workflow y publica la aplicación.

No pegues tokens en prompts, repositorios, archivos públicos ni capturas. No reutilices secretos de ERIMAR STYLE, GitHub, Vercel, MongoDB o MARK 7 entre servicios.

## C. Prueba segura

En un workspace de prueba, ejecuta `plan_project` con un objetivo ficticio y sin datos personales. Ejemplo:

- `goal`: `Create a demo ecommerce website`
- `kind`: `ecommerce`

Una respuesta correcta debe indicar `mode: "plan-only"` y `requires_human_approval: true`. Esto demuestra que el conector llegó al planificador; no demuestra permisos de ejecución ni acceso a herramientas de terceros.

## D. Cómo ofrecerlo a otros usuarios de Dify

- **Distribución directa:** comparte el repositorio y esta guía; cada usuario descarga su propio artifact y lo instala en su workspace.
- **Marketplace público:** requiere preparar la ficha, política de privacidad, pruebas y enviar el plugin al proceso de revisión/publicación de Dify. Subir el código a GitHub no lo publica automáticamente en el Marketplace.
- **Aislamiento multiusuario:** cada operador/tenant debe tener su propio token revocable, cuotas, límites y registro de uso. Nunca compartas una credencial global entre clientes.
- **Herramientas de otros usuarios:** el plugin no enumera ni importa automáticamente plugins, credenciales o workspaces ajenos. El usuario instala/configura sus propios plugins en Dify y autoriza expresamente cualquier integración que quiera exponer.

## E. Arquitectura y conexión bidireccional

- Dify → plugin MARK 7 → API MARK 7: solicita planes de referencia.
- ERIMAR STYLE → puente server-side Dify (PR #335 integrado en `erimar-ecosystem`): invoca una aplicación Dify publicada mediante su Service API. Requiere `DIFY_API_BASE_URL` y una `DIFY_API_KEY` de esa aplicación, guardadas como secretos del servidor ERIMAR.
- Las herramientas que un usuario configura dentro de un Agent/Workflow se ejecutan como parte de esa aplicación publicada. No se exponen como RPC independientes por el simple hecho de instalar este plugin.

El endpoint alojado de MARK 7 puede permanecer en modo deshabilitado hasta que el operador habilite el gateway, configure token por instalación y Redis compartido para cuotas, y publique una versión compatible. Un endpoint de salud HTTP 200 no confirma que `/api/plan` acepte solicitudes.

## F. Seguridad de red

El Plugin Daemon debe tener controles de salida de red para bloquear destinos privados/no autorizados y mitigar DNS rebinding/SSRF. Usa HTTPS válido, restringe los destinos permitidos cuando sea posible y no apuntes el plugin a localhost, IPs privadas ni servicios de metadata cloud. Las credenciales deben guardarse como campos secretos del plugin.

## Referencias

- [Repositorio ERIMAR MARK 7](https://github.com/gaitanerika203-eng/erimar-mark-7-public)
- [Workflow de empaquetado](https://github.com/gaitanerika203-eng/erimar-mark-7-public/actions/workflows/dify-package-cloud.yml)
- [Dify Plugins](https://docs.dify.ai/)
- [Requisitos de envío al Marketplace](https://github.com/langgenius/dify-plugins/blob/main/docs/plugin-submission-requirements.md)
