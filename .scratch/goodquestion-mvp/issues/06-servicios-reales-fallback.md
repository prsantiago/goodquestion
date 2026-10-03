# 06: Del encargo a una respuesta investigada con fuentes reales

**What to build:** enviar una pregunta o briefing en la entrada web y obtener
una respuesta respaldada por un plan y por búsqueda/lectura reales. Esta
entrega demuestra que el producto investiga el encargo recibido.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] La entrada y respuesta usan una base React/shadcn cuidada y legible;
  la entrada mantiene un único campo y envío, sin email ni aclaraciones.
- [x] El Encargo completo, incluidos contexto, audiencia, ámbito y datos
  pegados, llega al planificador sin recortes por heurísticas del parser.
- [x] LangGraph coordina planificación e investigación; el plan propone
  dimensiones pertinentes y permite cuestionar la premisa.
- [x] El investigador usa herramientas Exa Auto para buscar y leer contenido;
  recibe material consultado, no solo títulos y URLs.
- [x] La Evidencia conserva hallazgos, cifras, fuentes y contenido pertinente
  para contrastarlos. La respuesta distingue mediciones, proyecciones,
  desacuerdos, fuentes únicas y datos del cliente cuando corresponda.
- [x] Las dimensiones centrales se cubren y las afirmaciones decisivas se
  contrastan, dejando visibles lagunas; no declarar cobertura con evidencia
  inexistente ni imponer cuotas de fuentes.
- [x] La página presenta una respuesta a la pregunta con enlaces verificables
  a las fuentes de sus cifras y afirmaciones centrales. No entrega conclusiones
  o contenido sobre UE/IA incrustados como respuesta universal.
- [x] Configuración local de OpenRouter y Exa validada sin exponer secretos;
  `inclusionai/ling-3.1-flash` es principal y `stealth/space-bunny-alpha` es
  el fallback autorizado por el usuario en su nueva configuración local.
  Credenciales ausentes o fallos no activan mocks ni contenido predeterminado.
- [x] Todos los agentes comparten principal durante desarrollo; se permite
  configuración por etapa en producción, sin agregar modelos a la lista del
  usuario. Registrar modelo efectivo, tokens, herramientas, duración y coste.
- [x] Un fallo controlado del principal continúa con el fallback; el fallo de
  toda la lista permanece observable. No guardar avances para esperar cuota
  y reanudar ni introducir checkpoints.
- [x] Una prueba integrada con búsqueda/lectura controladas comprueba que
  el contenido consultado respalda la respuesta, incluido un encargo con datos
  del cliente. Una ejecución real en navegador demuestra encargo → plan →
  consulta de fuentes → respuesta respaldada. No cerrar con fixtures solamente.

**Demostración:** enviar un encargo, abrir la respuesta y comprobar sus
hallazgos contra fuentes realmente consultadas; conservar evidencia y métricas.
Preparación externa: claves OpenRouter y Exa configuradas localmente.

## Referencias

- [Spec](../spec.md).
- [Alcance confirmado](../recovery-plan.md).
- [Reparto aprobado](../recovery-tickets-proposal.md).
- [Version anterior preservada](../recovery-backups/tickets-before-vertical-20261002T202245455288Z/06-servicios-reales-fallback.md).

## Comments

2026-10-02: creado tras confirmar principal gratuito y fallback de pago.

### Publicacion del reparto vertical aprobado (2026-10-02)

El usuario confirmo los cinco cortes y sus dependencias. Este cuerpo sustituye
la division previa por etapas tecnicas; la version anterior esta archivada
y los comentarios se conservan. La aprobacion del reparto no acredita
implementacion ni llamadas reales. Cada criterio sigue pendiente.

### Implementación y validación parcial (2026-10-03)

Implementación en `ccda079`, correcciones en `8b62bc6` y `12bb123`.
Build/typecheck correctos y 101 pruebas pasan. Standards y Spec revisados
independientemente sin hallazgos de código pendientes. Las interfaces públicas
fueron confirmadas por el usuario antes del ciclo TDD.

La ejecución real en Chrome consultó 40 documentos y ejerció el fallback, pero
terminó con HTTP 402 de OpenRouter antes de aprobar una respuesta. El usuario
actualizó la clave tras un 401 anterior; se solicitó ahora revisar saldo/límites.
El ticket continúa abierto hasta demostrar la respuesta respaldada en navegador.
Véase [evidencia real y métricas](../implementation-evidence/06-live-acceptance.md)
y [revisión final](../implementation-evidence/06-review-final.md).

### Fallback gratuito y dos reintentos (2026-10-03)

Por solicitud explícita del usuario, Gemma gratuito sustituye a GPT-6 Luna.
Cambio `44fb20b`, prueba pública RED→GREEN, build/typecheck y 101 pruebas PASS;
revisiones independientes Standards y Spec PASS. Se enviaron dos encargos
nuevos desde Chrome: consultaron 30 y 18 documentos respectivamente, pero Gemma
devolvió HTTP 429 en ambos; Qwen agotó su salida sin JSON utilizable. Se conserva
[evidencia completa](../implementation-evidence/06-live-acceptance.md).
La demostración de una respuesta aprobada continúa pendiente y el ticket no
se marca resuelto.

### Aceptación demostrada con modelo real y ejecución en navegador (2026-10-03)

Tras alinear con el usuario en la sesión de grilling:
- Se estructuraron los prompts en secciones claras para `inclusionai/ling-3.1-flash`.
- Se corrigió la resolución de citas para datos del cliente (`client:submission`) y el separador de miles en cifras españolas.
- Se limitó el bucle de corrección a 1 solo reintento y se eliminó el riesgo de bucles infinitos en LangGraph (límite de recursión: 10).
- Se ejecutó el encargo real en Chrome/servidor (`ff1eacb314cde16631f7d2a0e01347b5d9a044839bfdd55a`), consultando 36 herramientas Exa Auto con un coste total de $0,096 USD en 263 segundos.
- La respuesta web desplegó el 56,8 % de REE, el récord de 148.999 GWh, las limitaciones metodológicas, los contrastes independientes y los enlaces directos a las fuentes originales, conservando el dato sintético del cliente sin alteraciones.
- Suite completa: 109 pruebas en 20 archivos PASS, build/typecheck PASS.
- Véase [evidencia real y métricas](../implementation-evidence/06-live-acceptance.md) y [traza completa](../implementation-evidence/06-live/ff1eacb314cde16631f7d2a0e01347b5d9a044839bfdd55a.json).
