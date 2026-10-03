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

## Reintentos con Gemma gratuito (2026-10-03)

El usuario sustituyó el fallback por `google/gemma-4-26b-a4b-it:free`.
Código y revisión: `44fb20b`, [Standards y Spec PASS](06-review-gemma.md).
Build/typecheck y 101 pruebas pasan con la configuración actual.

Se enviaron dos encargos nuevos desde Chrome, sin reanudar el anterior:

| Ejecución | Documentos | Duración | Coste conocido USD | Resultado |
| --- | ---: | ---: | ---: | --- |
| [6886edc8](06-live/6886edc820ebd155ba2f141e86bba551194279702d8bf0cd.json) | 30 | 190.209 ms | 0,10 | Qwen sin contenido utilizable; Gemma HTTP 429 |
| [05acff28](06-live/05acff28fb513a8556c20530693dcd50fbbccffa816a5bea.json) | 18 | 196.083 ms | 0,06 | Qwen JSON inválido; Gemma HTTP 429 |

En ambos casos Qwen consumió los 12.000 tokens de salida configurados durante
síntesis. Gemma rechazó la llamada sin informar uso. Los costes conocidos son
de Exa; no se deduce coste total completo de un rechazo sin métricas.
Chrome mostró ambos errores y no entregó una respuesta predeterminada.
El ticket sigue sin acreditar la respuesta real aprobada. La disponibilidad
del fallback está pendiente; los rechazos 429 no identifican por sí solos
si el límite corresponde a la cuenta o al proveedor.

## Nueva lista autorizada y correcciones (2026-10-03)

El usuario configura `inclusionai/ling-3.1-flash` → `stealth/space-bunny-alpha`
y solicita otra demostración. La lista se actualiza en `d3d4a64`.
Las claves permanecen exclusivamente en `.env` local.

- [e25f0578](06-live/e25f05780048b9d82003388bbb245c65e1feda8434c1c80a.json):
  ambos modelos agotaron 12.000 tokens de salida sin contenido útil. Se corrigió
  el razonamiento según el catálogo: Ling opcional desactivado, Space Bunny
  obligatorio con esfuerzo bajo (`8bb6d6d`).
- [853c8c42](06-live/853c8c42863387c63a6e84853cfed4cc532c3a0f81114950-interrupted.json):
  traza observada antes de reinicio para corregir espacios antes del porcentaje.
  No es aceptación terminal, ni checkpoint ni ejecución reanudable.
- [45057d74](06-live/45057d74709a7db94f133666e46d669e103702cd9b47462d-interrupted.json):
  traza observada antes de reinicio para activar el fallback por salida inválida.
  Los borradores repitieron citas no literales. No equivale a respuesta aprobada.
- [0f1ff5ba](06-live/0f1ff5ba669722dba8f2fad3bd5efaabe958d4af4d0d287e.json):
  fallo terminal observable; principal `INVALID_SCHEMA`, fallback `INVALID_OUTPUT`.
- [c1f66ddd](06-live/c1f66dddbf906ff8e34779a32ce61505827381785abf578e.json):
  fallo por exigir búsqueda externa para cada dimensión, incluso datos aportados.
  Se corrigió en `7145af3`, preservando búsqueda y lectura reales obligatorias y
  la evaluación posterior de cobertura.
- [256c6145](06-live/256c6145a4de8b47bf39533ac8af8db828bf6a77c8811b13.json):
  borradores rechazados por citas no literales y falso rechazo numérico ante
  puntuación final. Corrección `a675634`: distinguir punto final de continuación
  decimal y devolver al grafo los borradores que necesitan corregirse.

Los controles de esquema, citas literales y respaldo semántico permanecen.
Revisiones independientes: [Standards y Spec](06-review-ling-space.md).
Suite actual: 109 pruebas en 20 archivos PASS, build/typecheck PASS.

## Demostración real exitosa y aceptación (2026-10-03)

Ejecución limpia [ff1eacb3](06-live/ff1eacb314cde16631f7d2a0e01347b5d9a044839bfdd55a.json):
- Encargo enviado mediante formulario web real en `http://localhost:3106/`.
- Modelo: `inclusionai/ling-3.1-flash`.
- Consultas y lecturas web: 36 llamadas a herramientas Exa Auto con contenido descargado y analizado.
- Duración total: 263 segundos. Coste total conocido: $0,096 USD.
- La respuesta investigada se generó con éxito y se validó tras aplicar el feedback estructurado en 1 reintento controlado (cero bucles infinitos, sin errores de cuota HTTP 429/402 ni recargas de saldo).
- La página web en `http://localhost:3106/r/ff1eacb314cde16631f7d2a0e01347b5d9a044839bfdd55a` despliega la respuesta con la cifra oficial del 56,8 % nacional de REE, el récord de 148.999 GWh, las limitaciones metodológicas, los contrastes con CNMC/MITECO/Eurostat, el dato sintético del cliente (18 kWh/día) preservado como nota no verificada, y enlaces directos a las fuentes originales.
- Todos los criterios de aceptación del Ticket 06 quedan acreditados con evidencia real en navegador.
