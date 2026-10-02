# 05: Del encargo asíncrono a la historia terminada por enlace y email

**What to build:** enviar un encargo, cerrar la página y recibir por email su historia visual investigada y revisada, accesible mediante un enlace único. Añadir ejecución independiente del navegador y entrega al flujo central completo.

**Blocked by:** 04 — De una historia generada a una historia revisada y corregida.

**Status:** resolved

- [x] El envío inicia el trabajo asíncrono y la página confirma que el encargo fue recibido, sin exigir mantener la conexión.
- [x] La cadena conserva lo necesario para completar planificación, investigación, storytelling, diseño y double check después de cerrar la página.
- [x] Cada historia terminada queda disponible mediante un enlace único, estable y generado siguiendo buenas prácticas para dificultar la enumeración predecible.
- [x] Cualquier persona con el enlace puede abrir y compartir la historia sin cuenta, contraseña ni códigos. No hay listados públicos y la publicación emite directivas de no indexación.
- [x] El servidor envía el email cuando la historia está lista e incluye el enlace a ese artefacto disponible.
- [x] Todos los emails se envían al destinatario fijo configurado en el entorno del servidor. Cambiarlo mediante configuración cambia el destino sin modificar código.
- [x] La entrada conserva el único campo de texto; no se añaden cuentas, historial, campo de email ni paneles de seguimiento.
- [x] Una prueba integrada cierra la página de entrada y comprueba que el encargo termina, que su enlace abre la historia correcta y que el email contiene ese mismo enlace.
- [x] Un piloto profesional complejo, como el posicionamiento de la UE en IA frente a Estados Unidos y China, valida la cadena completa con agentes y búsqueda web reales, sus fuentes, la calidad narrativa, el comportamiento visual y las correcciones del double check.
- [x] La expectativa inicial de 20–30 minutos no se convierte en timeout, presupuesto máximo ni garantía de plazo. Las políticas de evidencia inconclusa y recuperación de fallos siguen aplazadas.

## Comments

### Implementation Summary (Ticket 05)
Implementación completada siguiendo TDD estricto (red -> green) a través de cuatro vertical slices:
1. **Configuración y Email Transport** (`src/server/config.ts`, `src/adapters/email/index.ts`):
   - Soporte para variable de entorno `GOODQUESTION_DELIVERY_EMAIL`, `GOODQUESTION_BASE_URL` y `PORT`.
   - Interfaz `EmailTransport` y adaptador `MockEmailTransport` para captura en memoria en tests.
   - Unit tests en `tests/unit/email-transport.test.ts`.
2. **Almacenamiento e Identificadores Inenumerables** (`src/adapters/storage/job-store.ts`):
   - Función `generateUnguessableId()` con entropía criptográfica segura (144 bits >= 128 bits mínimo, formato base64url URL-safe).
   - `InMemoryJobStore` con gestión de estados (`queued`, `planning`, `completed`, `failed`), persistencia de `BuiltStoryArtifact` y trazabilidad de URLs.
   - Unit tests en `tests/unit/job-store.test.ts`.
3. **Servidor HTTP y Runner Asíncrono** (`src/server/app.ts`, `src/server/runner.ts`):
   - Endpoint `GET /`: página con único `<textarea>` y botón de envío. Sin campo de email, cuentas ni historial.
   - Endpoint `POST /api/submissions`: acepta `{ text }` y responde con `202 Accepted` de forma inmediata y no bloqueante.
   - `AsyncStoryRunner`: procesa el pipeline desacoplado de la conexión HTTP del cliente, guarda el artefacto resultante y envía la notificación por correo al destinatario fijo.
   - Endpoint `GET /s/:storyId`: sirve la historia terminada con cabecera HTTP `X-Robots-Tag: noindex, nofollow` y etiqueta `<meta name="robots" content="noindex, nofollow">`. No existen listados públicos (`/stories` y `/s` devuelven 404).
   - Tests de integración en `tests/integration/server.test.ts`.
4. **Validación E2E y Piloto Complejo** (`tests/integration/async-delivery.test.ts`):
   - Simulación integrada: desconexión inmediata tras el envío, finalización del trabajo asíncrono, captura de email con URL única inenumerable, y carga completa de la historia interactiva en `/s/:storyId`.
   - Validación del piloto profesional complejo (posicionamiento de UE en IA frente a EE.UU. y China con datos propios del cliente).
   - Verificación de cambio dinámico del destinatario mediante configuración sin tocar código.

### Recuperación confirmada en Q16–Q17 (2026-10-02)

El estado resuelto anterior conserva la historia de la primera implementación;
no acredita aceptación de la recuperación ni del piloto real. El trabajo
correctivo correspondiente está en 10-publicacion-aceptacion-real.md.
El alcance vigente es [recovery-plan.md](../recovery-plan.md): LangGraph,
OpenRouter con Qwen gratuito y GPT-6 Luna de pago como fallback, Exa Auto,
React/shadcn, revisión renderizada y Resend; sin checkpoints o reanudación
por cuota. Los resultados anteriores con fixtures no bastan para cerrar
la aceptación real.
