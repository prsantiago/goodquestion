# 06: Del encargo a una respuesta investigada con fuentes reales

**What to build:** enviar una pregunta o briefing en la entrada web y obtener
una respuesta respaldada por un plan y por búsqueda/lectura reales. Esta
entrega demuestra que el producto investiga el encargo recibido.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] La entrada y respuesta usan una base React/shadcn cuidada y legible;
  la entrada mantiene un único campo y envío, sin email ni aclaraciones.
- [ ] El Encargo completo, incluidos contexto, audiencia, ámbito y datos
  pegados, llega al planificador sin recortes por heurísticas del parser.
- [ ] LangGraph coordina planificación e investigación; el plan propone
  dimensiones pertinentes y permite cuestionar la premisa.
- [ ] El investigador usa herramientas Exa Auto para buscar y leer contenido;
  recibe material consultado, no solo títulos y URLs.
- [ ] La Evidencia conserva hallazgos, cifras, fuentes y contenido pertinente
  para contrastarlos. La respuesta distingue mediciones, proyecciones,
  desacuerdos, fuentes únicas y datos del cliente cuando corresponda.
- [ ] Las dimensiones centrales se cubren y las afirmaciones decisivas se
  contrastan, dejando visibles lagunas; no declarar cobertura con evidencia
  inexistente ni imponer cuotas de fuentes.
- [ ] La página presenta una respuesta a la pregunta con enlaces verificables
  a las fuentes de sus cifras y afirmaciones centrales. No entrega conclusiones
  o contenido sobre UE/IA incrustados como respuesta universal.
- [ ] Configuración local de OpenRouter y Exa validada sin exponer secretos;
  Qwen gratuito es principal y GPT-6 Luna es el fallback de pago autorizado.
  Credenciales ausentes o fallos no activan mocks ni contenido predeterminado.
- [ ] Todos los agentes comparten principal durante desarrollo; se permite
  configuración por etapa en producción, sin agregar modelos a la lista del
  usuario. Registrar modelo efectivo, tokens, herramientas, duración y coste.
- [ ] Un fallo controlado del principal continúa con el fallback; el fallo de
  toda la lista permanece observable. No guardar avances para esperar cuota
  y reanudar ni introducir checkpoints.
- [ ] Una prueba integrada con búsqueda/lectura controladas comprueba que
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
