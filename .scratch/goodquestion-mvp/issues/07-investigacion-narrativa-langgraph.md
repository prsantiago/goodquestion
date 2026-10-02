# 07: Del encargo a una respuesta narrada con storyboard

**What to build:** enviar el mismo tipo de encargo y recibir una explicación
narrada que utiliza su investigación y cuyo storyboard interno prepara el
recorrido visual posterior. La progresión argumental es visible en la respuesta.

**Blocked by:** 06 — Del encargo a una respuesta investigada con fuentes reales.

**Status:** ready-for-agent

- [ ] Cada nueva ejecución parte del Encargo, planifica e investiga antes de
  elaborar la Narrativa; no sustituirla por una historia preparada previamente.
- [ ] Storytelling recibe Encargo, Plan de Investigación y Evidencia pertinente
  y produce Narrativa y Storyboard con traspasos validados.
- [ ] La respuesta responde al encargo con progresión clara y matices;
  representa los actores y dimensiones solicitados sin reducir una pregunta
  multidimensional a un único indicador.
- [ ] Las cifras y afirmaciones centrales de la respuesta narrada conservan
  fuentes y las distinciones de evidencia; no añadir conclusiones o números
  ajenos al material investigado.
- [ ] El agente decide estructura, extensión y escenas pertinentes; no forzar
  cinco escenas, la misma secuencia argumental o el catálogo visual actual.
- [ ] Presentar la Narrativa en una página web cuidada con fuentes accesibles;
  conservar el Storyboard internamente sin añadir una vista o aprobación humana
  obligatoria al producto.
- [ ] Aplicar configuración/fallback y métricas de 06 a storytelling; un fallo
  no se oculta usando una plantilla determinista.
- [ ] Una prueba integrada comprueba relación entre evidencia y narrativa,
  incluyendo desacuerdos y datos aportados. Una ejecución real demuestra el
  cambio de respuesta investigada a explicación narrada, con fuentes abiertas
  desde la página y revisión editorial de desarrollo documentada.

**Demostración:** ejecutar un encargo y recorrer su explicación, comprobar
argumento, matices y fuentes y consultar el Storyboard como evidencia interna.

## Referencias

- [Spec](../spec.md).
- [Alcance confirmado](../recovery-plan.md).
- [Reparto aprobado](../recovery-tickets-proposal.md).
- [Version anterior preservada](../recovery-backups/tickets-before-vertical-20261002T202245455288Z/07-investigacion-narrativa-langgraph.md).

## Comments

2026-10-02: no resolver por número de tests, URLs o existencia de una página.

### Publicacion del reparto vertical aprobado (2026-10-02)

El usuario confirmo los cinco cortes y sus dependencias. Este cuerpo sustituye
la division previa por etapas tecnicas; la version anterior esta archivada
y los comentarios se conservan. La aprobacion del reparto no acredita
implementacion ni llamadas reales. Cada criterio sigue pendiente.
