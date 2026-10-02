# Reparto aprobado de tickets verticales para la recuperación

Fecha: 2026-10-02. Reparto confirmado por el usuario y publicado con
`to-tickets` en los tickets individuales 06–10, con estado `ready-for-agent`.
Sustituye su división previa por etapas técnicas; se preservan versiones
anteriores y comentarios. No acredita implementación o pruebas reales.

Fuente: [spec](spec.md), [plan confirmado](recovery-plan.md),
[revisión de Hanademi](hanademi-review.md), ADR 0002 y ADR 0003.
Ante una discrepancia con notas anteriores, prevalecen Q16–Q17: principal
Qwen gratuito, fallback GPT-6 Luna de pago, sin checkpoints o reanudación por cuota.

## Cómo se divide el trabajo

Cada corte parte del Encargo y entrega un resultado web comprobable. Incluye
entrada, coordinación, contratos/datos, presentación y pruebas del comportamiento
que incorpora. Las etapas se extienden progresivamente hasta completar el MVP.
Las primeras respuestas son entregas de desarrollo; no se anuncian como una
Historia Visual final revisada ni sustituyen la aceptación del producto.

| Ticket propuesto | Bloqueado por | Resultado demostrable |
| --- | --- | --- |
| 06 | Ninguno | Encargo → planificación e investigación reales → respuesta web con fuentes |
| 07 | 06 | Encargo → investigación → narrativa fundamentada y storyboard → respuesta narrada |
| 08 | 07 | Encargo → narrativa → construcción → Historia Visual específica y funcional |
| 09 | 08 | Encargo → Historia Visual → revisión renderizada → correcciones verificadas |
| 10 | 09 | Encargo, incluso con navegador cerrado → historia revisada → enlace estable y email real |

Se proponen cinco cortes para mantener separados los resultados verificables
de narrativa y de generación visual. Si se unen 07 y 08, se pierde ese punto
de comprobación independiente y aumenta el trabajo del mismo ticket.

Los bloqueos son directos: 10 necesita el recorrido revisado de 09; 06–08 son
sus dependencias transitivas y no se repiten como bloqueos adicionales.
Se puede preparar trabajo por adelantado, pero eso no desbloquea la aceptación
de una entrega que depende de un resultado todavía no demostrado.

## Preparación y prefactoring

La implementación ya tiene una copia recuperable. Antes de sustituir el núcleo,
el primer ticket integra el ajuste mínimo para ejecutar el corte investigado
desde la entrada existente y presentar su resultado. Se revisan y reutilizan
IDs, noindex, rutas y contratos útiles. Cada ticket incorpora los cambios de
contrato que necesita manteniendo verificable el recorrido anterior.

No se identifica un refactor mecánico amplio que necesite expand–contract o
un ticket separado de prefactoring. No se exige borrar toda la implementación.
Mantener mocks solo en pruebas explícitas; no conservar los fallbacks ocultos
como comportamiento del recorrido real.

## 06: Del encargo a una respuesta investigada con fuentes reales

**What to build:** enviar una pregunta o briefing en la entrada web y obtener
una respuesta respaldada por un plan y por búsqueda/lectura reales. Esta
entrega demuestra que el producto investiga el encargo recibido.

**Blocked by:** None (can start immediately).

Estado publicado: `ready-for-agent`.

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

## 07: Del encargo a una respuesta narrada con storyboard

**What to build:** enviar el mismo tipo de encargo y recibir una explicación
narrada que utiliza su investigación y cuyo storyboard interno prepara el
recorrido visual posterior. La progresión argumental es visible en la respuesta.

**Blocked by:** 06 — Del encargo a una respuesta investigada con fuentes reales.

Estado publicado: `ready-for-agent`.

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

## 08: Del encargo a una Historia Visual específica que evoluciona con el scroll

**What to build:** enviar una pregunta y obtener una página diseñada por el
agente a partir de su investigación y Storyboard, con visuales que explican
la respuesta y se construyen o transforman al desplazarse.

**Blocked by:** 07 — Del encargo a una respuesta narrada con storyboard.

Estado publicado: `ready-for-agent`.

- [ ] El recorrido completo pasa Narrativa, Storyboard y Evidencia al agente
  de diseño/construcción, usando la configuración/fallback del recorrido real.
- [ ] Base React/shadcn compartida y libertad para composiciones y código
  visual específicos por historia; no restringir al catálogo del constructor
  anterior, tarjetas repetidas o una plantilla fija.
- [ ] La dirección visual incorpora jerarquía, tipografía, escala, espacio,
  color y transiciones siguiendo los criterios observados en Hanademi.
- [ ] Cada visual expresa una relación pertinente y respaldada por evidencia;
  escalas, unidades, etiquetas, leyendas y comparaciones coinciden con los datos.
  Ejes sin datos, escenas vacías o líneas sin hitos cuentan como defectos.
- [ ] Los pasos de scroll coordinan texto y cambios del visual. Recorrer hacia
  delante y atrás conserva estados coherentes; una animación decorativa aislada
  no cumple el requisito de explicación visual.
- [ ] Compilar y abrir el artefacto generado y corregir fallos de construcción;
  guardar la Historia Visual y la evidencia necesaria para relacionarla con
  sus fuentes. No incorporar recuperación de ejecución desde checkpoints.
- [ ] Fuentes y cifras tienen enlaces funcionales; proyecciones, desacuerdos,
  evidencia limitada y datos del cliente mantienen sus distinciones.
- [ ] La historia es legible y utilizable en desktop y móvil y mantiene acceso
  al contenido esencial, incluyendo reducción de movimiento.
- [ ] Pruebas del recorrido comprueban datos, enlaces y coordinación narrativa;
  una ejecución real con investigación produce una Historia Visual recorrida
  en navegador, con capturas de estados y tamaños relevantes.
- [ ] Una pregunta de otro tema produce una explicación visual pertinente,
  sin heredar etiquetas o conclusiones de UE/IA. Registrar modelo y métricas
  del diseño junto con los resultados de la ejecución.

**Demostración:** enviar un encargo, abrir su Historia Visual y recorrer
transformaciones coordinadas, fuentes y presentación en desktop y móvil.

## 09: Del encargo a una Historia Visual revisada y corregida

**What to build:** recibir la Historia Visual después de que Double Check
revise Narrativa y estados renderizados, dirija correcciones a sus agentes
responsables y vuelva a comprobar el artefacto reconstruido.

**Blocked by:** 08 — Del encargo a una Historia Visual específica que evoluciona con el scroll.

Estado publicado: `ready-for-agent`.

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

## 10: Del encargo asíncrono a la historia revisada por enlace y email

**What to build:** enviar el encargo, cerrar la página y recibir por Resend
el enlace a su Historia Visual investigada y revisada, accesible y compartible
sin cuentas. Completa la entrega del recorrido verificado en 09.

**Blocked by:** 09 — Del encargo a una Historia Visual revisada y corregida.

Estado publicado: `ready-for-agent`.

- [ ] Enviar el encargo confirma recepción; el servidor completa la cadena
  al cerrar el navegador. No añadir email, cuentas, aclaraciones o panel de
  progreso a la entrada ni un flujo humano de aprobación por historia.
- [ ] La historia revisada se publica con Enlace Único criptográfico y estable;
  conservar historias terminadas, evidencia y metadatos con SQLite/archivos.
  El enlace sigue funcionando tras reiniciar el servidor.
- [ ] Abrir y compartir el enlace sin contraseña o códigos; emitir noindex
  y nofollow en respuesta y documento y no ofrecer listados públicos.
- [ ] Integrar Resend y configuración local de remitente/destinatario fijo;
  enviar el enlace cuando el artefacto revisado ya está disponible.
  El texto del Encargo no decide el destino del correo.
- [ ] Cambiar destinatario configurado cambia la entrega sin modificar código;
  un fallo de envío es observable y no sustituye el artefacto por un mock.
- [ ] La persistencia del resultado no incorpora checkpoints de ejecución,
  reanudación de encargos interrumpidos ni espera programada por cuota.
- [ ] Una prueba integrada cierra la conexión inicial y comprueba resultado,
  enlace y correo del mismo encargo; comprobar acceso después de reiniciar.
- [ ] El piloto UE/Estados Unidos/China ejecuta todas las etapas con modelos,
  búsqueda/lectura y correo reales, representa los tres ámbitos sin conclusión
  prescrita y conserva fuentes y limitaciones pertinentes.
- [ ] Revisar el piloto en navegador desktop/móvil y conservar capturas,
  evidencia, reportes, correcciones y métricas de toda la ejecución. Verificar
  adaptabilidad con la pregunta de otro tema iniciada en 08.
- [ ] Cerrar solo con evidencia real y evaluación narrativa/visual documentada;
  fixtures y existencia de HTML no acreditan aceptación. No convertir plazos
  orientativos en timeout ni imponer límites de coste, fuentes o correcciones.

**Demostración:** enviar el piloto, cerrar la página, recibir el email real,
abrir/compartir el enlace y verificar su historia y persistencia tras reinicio.
Preparación externa adicional: clave Resend, remitente permitido y destinatario fijo.

## Publicación del reparto aprobado

Se actualizaron los tickets individuales 06–10 con estos recorridos, criterios
y bloqueos, manteniendo sus números y referencias. Se archivaron las versiones
previas y conservaron los comentarios. Los tickets 01–05, su reparto histórico
y la spec padre permanecen intactos.

La frontera inicial es 06; tras completarlo se desbloquea 07, luego 08, 09 y 10.
Las credenciales son preparación de ejecución para la aceptación real de los
tickets que las necesitan; su ausencia no convierte un test con mocks en PASS.

## Confirmación del usuario

El usuario respondió «confirmo» al reparto, granularidad y bloqueos directos
06 → 07 → 08 → 09 → 10. Se publicaron los cinco tickets tras esa confirmación,
según el paso 4 de `to-tickets`.


## Tickets publicados

- [06: Del encargo a una respuesta investigada con fuentes reales](issues/06-servicios-reales-fallback.md)
- [07: Del encargo a una respuesta narrada con storyboard](issues/07-investigacion-narrativa-langgraph.md)
- [08: Del encargo a una Historia Visual específica que evoluciona con el scroll](issues/08-interfaz-historias-visuales.md)
- [09: Del encargo a una Historia Visual revisada y corregida](issues/09-double-check-renderizado.md)
- [10: Del encargo asíncrono a la historia revisada por enlace y email](issues/10-publicacion-aceptacion-real.md)
