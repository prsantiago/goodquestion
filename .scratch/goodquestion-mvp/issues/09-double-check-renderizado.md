# 09: Del encargo a una Historia Visual revisada y corregida

**What to build:** recibir la Historia Visual después de que Double Check
revise Narrativa y estados renderizados, dirija correcciones a sus agentes
responsables y vuelva a comprobar el artefacto reconstruido.

**Blocked by:** 08 — Del encargo a una Historia Visual específica que evoluciona con el scroll.

**Status:** ready-for-agent

- [ ] El recorrido parte del Encargo y completa investigación, Narrativa y
  construcción antes del Double Check.
- [ ] El revisor recibe evidencia, narrativa y capturas de estados pertinentes
  del artefacto real; integrar entrada de imagen con el modelo configurado.
  No sustituir revisión visual por búsqueda de fragmentos HTML.
- [ ] Revisar coherencia del argumento y fuentes, unidades, periodos, matices,
  visuales, composición, legibilidad y funcionamiento del scroll.
- [ ] Cada corrección indica responsabilidad, escena/estado, defecto observable,
  respaldo o captura, cambio solicitado y criterio de comprobación.
- [ ] Storytelling y/o diseño reciben y aplican feedback; reconstruir, capturar
  y volver a revisar correcciones y regresiones pertinentes.
- [ ] No devolver a investigación, pedir edición o aprobación humana por
  encargo ni aprobar automáticamente por agotar un contador editorial.
  El objetivo es continuar hasta entregar el artefacto corregido.
- [ ] Una salida con defectos pendientes no se anuncia como Historia Visual
  terminada que superó revisión. Errores técnicos usan el fallback acordado,
  sin contenido simulado ni guardado de avances para esperar cuota.
- [ ] Conservar capturas, reportes y correcciones fallidas y exitosas como
  evidencia de revisión; registrar modelo efectivo, tokens, duración y coste.
- [ ] Un defecto controlado de storytelling y uno de diseño demuestran feedback,
  corrección y efecto observable en el artefacto final. El recorrido real
  verifica revisión de imágenes y conserva evidencia de una historia corregida.

**Demostración:** ejecutar el encargo con un defecto controlado y comparar
resultado/capturas antes y después, incluida la nueva revisión del artefacto.

## Referencias

- [Spec](../spec.md).
- [Alcance confirmado](../recovery-plan.md).
- [Reparto aprobado](../recovery-tickets-proposal.md).
- [Version anterior preservada](../recovery-backups/tickets-before-vertical-20261002T202245455288Z/09-double-check-renderizado.md).

## Comments

2026-10-02: conservar los reportes de fallos y correcciones como evidencia;
esto no introduce checkpoints ni un flujo humano de aprobación por historia.

### Publicacion del reparto vertical aprobado (2026-10-02)

El usuario confirmo los cinco cortes y sus dependencias. Este cuerpo sustituye
la division previa por etapas tecnicas; la version anterior esta archivada
y los comentarios se conservan. La aprobacion del reparto no acredita
implementacion ni llamadas reales. Cada criterio sigue pendiente.
