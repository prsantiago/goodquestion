# Ticket 06: evidencia real y aceptación pendiente

Fecha: 2026-10-03. Código: `12bb123`. Navegador: Google Chrome,
`http://localhost:3106/`. No se considera cerrado el ticket.

## Verificaciones completadas

- Build y typecheck correctos; suite completa: 101 pruebas en 20 archivos.
- Revisiones independientes Standards y Spec sin hallazgos de código pendientes:
  [revisión final](06-review-final.md).
- Encargo enviado mediante el formulario real, con audiencia, ámbito y dato
  sintético del cliente de 18 kWh/día, sin anualizarlo.
- OpenRouter y Exa realizaron llamadas reales. Hubo éxito de Qwen y fallback
  a GPT-6 Luna tras rechazos del principal. Se consultaron 40 documentos mediante
  56 llamadas de herramientas y se registraron 20 intentos de modelo.
- La ejecución duró 1.258.494 ms. Coste conocido: USD 0,25939115; el coste total
  permanece incompleto porque el proveedor no informa uso de todos los fallos.
- Las citas no literales y las afirmaciones sin respaldo se devolvieron a
  síntesis. Se conservaron nueve intentos, documentos, borradores y métricas.
- Chrome mostró el fallo terminal al recibir HTTP 402 en el fallback, sin
  presentar el borrador como respuesta aprobada.

## Evidencia conservada

[Registro completo de la ejecución](06-live/9228c99599adbd97fb44f8e08193dde44d61af3cf325df79.json).
El registro contiene texto público consultado y un encargo sintético, no claves.
Los documentos de Red Eléctrica consultados contienen el 56,8 % nacional de 2024;
el investigador buscó además CNMC y MITECO para distinguir periodos, bases de
cálculo y procedencia estadística. Esta observación no aprueba el borrador.

## Pendiente

OpenRouter rechazó el último intento de GPT-6 Luna con HTTP 402. Se solicitó al
usuario revisar saldo o límites. Hay que iniciar una ejecución nueva cuando el
servicio vuelva a estar disponible, abrir su respuesta aprobada en Chrome y
contrastar los hallazgos decisivos contra los documentos consultados. No existe
checkpoint ni reanudación del trabajo fallido. No se acredita la demostración
completa con los fixtures ni con este intento real fallido.
