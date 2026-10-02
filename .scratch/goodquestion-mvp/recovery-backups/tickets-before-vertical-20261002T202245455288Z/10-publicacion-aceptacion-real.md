# 10: Publicación, correo y aceptación del piloto real

Status: ready-for-agent
Type: task
Blocked by: 06, 07, 08, 09

## Qué construir

Integrar la cadena corregida con ejecución en el servidor, publicación estable
y Resend. Cerrar la recuperación mediante evidencia de investigación y calidad
visual, sin reutilizar la validación histórica con mocks como aceptación.

## Criterios de aceptación

- [ ] El encargo continúa al cerrar la página inicial; no implementar un panel
  de progreso ni recuperación desde una etapa guardada.
- [ ] Conservar historias terminadas, evidencia y metadatos para que sus enlaces
  sigan funcionando tras reiniciar el servidor. No confundir esto con reanudar
  encargos interrumpidos.
- [ ] Reutilizar IDs criptográficos/noindex tras verificarlos, sin listados
  públicos ni autenticación nueva.
- [ ] Enviar por Resend al destinatario fijo el enlace de una historia revisada
  y disponible; verificar destinatario, remitente y entrega real.
- [ ] Ejecutar pregunta → plan → investigación → narrativa → diseño → revisión
  y correcciones → publicación con modelos y herramientas reales.
- [ ] El piloto UE/Estados Unidos/China responde los tres ámbitos y conserva
  fuentes, limitaciones y desacuerdos relevantes sin conclusión prescrita.
- [ ] Una segunda pregunta de otro tema demuestra adaptabilidad del proceso.
- [ ] Registrar modelos efectivos, coste, duración, tokens, llamadas de búsqueda,
  artefactos, capturas y correcciones; no prometer coste o plazo fijo.
- [ ] Revisar desktop/móvil y enlaces; los criterios de aceptación visual
  deben respaldarse con observación en navegador y evidencia persistente.
- [ ] Los tickets se cierran con evidencia real. Tests de fixtures o HTML
  no sustituyen el piloto; esta revisión de desarrollo no añade un paso humano
  a cada ejecución del producto.

## Referencias

- [Spec actualizada](../spec.md) y [plan confirmado](../recovery-plan.md).
- Corrige la aceptación histórica del ticket 05 y del conjunto 01–04.

## Comments

2026-10-02: las claves aún se configurarán en `.env`; este piloto no se ha
ejecutado ni debe declararse aceptado por preparar estos tickets.
