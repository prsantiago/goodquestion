# Reparto aprobado de tickets para el MVP de GoodQuestion

Reparto aprobado por el usuario. Los cinco tickets están publicados individualmente en el tracker local con estado ready-for-agent y dependencias secuenciales. Este documento conserva el reparto acordado como referencia.

La primera propuesta concentraba la cadena completa en 01 y dejaba el resto como ampliaciones. Este reparto divide el núcleo en recorridos crecientes, cada uno iniciado desde el mismo encargo y verificable por su resultado. Las responsabilidades de investigación, storytelling, diseño y revisión son componentes esenciales del MVP.

Cada ticket comprende el comportamiento integrado necesario: entrada, coordinación, conservación de los resultados pertinentes, presentación y comprobación del recorrido. No son tickets para construir agentes aislados. Durante el desarrollo, las primeras entregas producen respuestas web sencillas; el artefacto final adquiere su narrativa visual y revisión conforme se completan los siguientes tickets. Las salidas internas del plan y la evidencia sirven para comprobar el proceso sin añadir un panel de progreso al producto.

## 01: De una pregunta a una respuesta investigada con fuentes

**What to build:** escribir una pregunta en el único campo de texto y recibir una respuesta web sencilla procedente de un plan de investigación y de la consulta de fuentes reales. Esta entrega coordina planificación e investigación; su resultado demuestra que la aplicación investiga la pregunta.

**Blocked by:** None (can start immediately).

- [ ] El usuario envía una pregunta y su contexto mediante un único campo de texto. No se solicita un email ni se hacen preguntas aclaratorias.
- [ ] El agente de planificación convierte el encargo en un plan que orienta la investigación, incluyendo las dimensiones centrales y la posibilidad de cuestionar la premisa.
- [ ] El agente de investigación sigue el plan e invoca herramientas reales para buscar en la web y consultar las fuentes pertinentes.
- [ ] El resultado conserva hallazgos, cifras, afirmaciones y su procedencia, incluyendo desacuerdos relevantes, proyecciones, mediciones y cifras con una sola fuente cuando correspondan.
- [ ] Los datos propios pegados en el encargo se mantienen como evidencia del cliente y el contexto explícito orienta la investigación. Se utiliza la fecha y la metadata disponible cuando falte contexto, sin acordar una política exhaustiva de inferencia o validación.
- [ ] La respuesta inicial se presenta en una página sencilla con enlaces a las fuentes y permite comprobar qué encontró la investigación. El plan y su evidencia se conservan internamente para las etapas posteriores.
- [ ] El cierre de investigación depende de la cobertura de las dimensiones centrales y del contraste de las afirmaciones decisivas, sin cuotas de fuentes ni límites de presupuesto por etapa.
- [ ] Un caso acotado con agentes y herramientas reales demuestra pregunta → plan → búsqueda y consulta de fuentes → respuesta respaldada. Una prueba integrada con resultados de búsqueda controlados comprueba ese mismo recorrido.
- [ ] El entorno, las herramientas y la coordinación necesarios se integran como parte de este comportamiento. No se impone un stack ni un proveedor concretos.

## 02: De una pregunta investigada a una narrativa con storyboard

**What to build:** enviar el mismo tipo de encargo y recibir una respuesta narrada a partir de la evidencia investigada, con un storyboard interno que describe cómo desarrollar visualmente el argumento. Se extiende el recorrido anterior con el agente de storytelling.

**Blocked by:** 01 — De una pregunta a una respuesta investigada con fuentes.

- [ ] La ejecución completa vuelve a partir de la pregunta, crea su plan e investiga antes de elaborar la narrativa.
- [ ] El agente de storytelling recibe la pregunta, contexto, plan y evidencia pertinente; construye una respuesta narrativa y un storyboard para el diseño posterior.
- [ ] La narrativa responde a la pregunta y puede matizar o corregir su premisa según la evidencia, sin presentar inversión u otro indicador aislado como explicación completa cuando se necesitan varias dimensiones.
- [ ] El storytelling conserva la procedencia de las cifras y las distinciones de evidencia, incluyendo desacuerdos y datos aportados por el cliente.
- [ ] El agente decide estructura y extensión adecuadas a la pregunta. El recorrido principal sintetiza la respuesta de forma agradable en vez de reproducir todo el análisis.
- [ ] La página sencilla presenta la narrativa y sus fuentes, de modo que el cambio respecto a la respuesta investigada anterior es verificable.
- [ ] El storyboard se conserva internamente para que el agente de diseño pueda construir la historia; no se añade aprobación editorial ni una vista obligatoria del storyboard para el cliente.
- [ ] Un caso integrado comprueba que la narrativa utiliza los hallazgos de investigación y representa sus matices sin añadir cifras o conclusiones ajenas a la evidencia.

## 03: De la narrativa a una historia visual que se dibuja con el scroll

**What to build:** enviar una pregunta y obtener una historia web diseñada por un agente a partir de su investigación y storyboard, con texto, escenas y visuales que evolucionan al hacer scroll. Esta entrega produce el artefacto visual central del producto.

**Blocked by:** 02 — De una pregunta investigada a una narrativa con storyboard.

- [ ] La ejecución completa pasa la narrativa, storyboard y evidencia al agente de diseño y construcción de la historia web.
- [ ] El artefacto coordina texto y visuales con la progresión narrativa; el scroll dibuja, conecta o transforma elementos para explicar relaciones.
- [ ] El agente elige recursos visuales pertinentes para la respuesta, sin plantilla, número de escenas ni duración de lectura obligatorios.
- [ ] Las cifras y afirmaciones representadas conservan enlaces y matices de evidencia. Los visuales corresponden a los datos y a las comparaciones que sostiene la investigación.
- [ ] El resultado se puede recorrer y presentar directamente en navegador, con acceso a fuentes, sin edición posterior ni exportaciones.
- [ ] La validación del recorrido en navegador comprueba legibilidad, transiciones, relación entre visual y texto y acceso al contenido esencial.
- [ ] Una ejecución con una pregunta investigada produce una composición visual específica para su respuesta; no se sustituye por una historia preparada de antemano.

## 04: De una historia generada a una historia revisada y corregida

**What to build:** enviar una pregunta y recibir su historia visual después de que el agente de double check haya revisado storytelling y diseño, solicitado las correcciones pertinentes y comprobado el resultado corregido.

**Blocked by:** 03 — De la narrativa a una historia visual que se dibuja con el scroll.

- [ ] El double check recibe la narrativa y el artefacto diseñado junto con la evidencia disponible que necesite para revisar su presentación.
- [ ] La revisión examina storytelling, coherencia de la presentación con la evidencia existente, diseño y funcionamiento de los visuales al hacer scroll.
- [ ] Los problemas detectados se devuelven al agente de storytelling o diseño según corresponda y las correcciones llegan al artefacto final.
- [ ] El resultado corregido se somete de nuevo a revisión cuando corresponda, sin intervención, edición o aprobación del cliente.
- [ ] El double check no devuelve el trabajo a investigación ni introduce una auditoría independiente de investigación.
- [ ] Una comprobación integrada con un defecto visible de storytelling o diseño demuestra que el resultado presentado incorpora la corrección.
- [ ] No se impone un presupuesto máximo de correcciones ni se inventa una política para el caso en que la revisión no alcance un resultado aceptable; esa decisión sigue aplazada.

## 05: Del encargo asíncrono a la historia terminada por enlace y email

**What to build:** enviar un encargo, cerrar la página y recibir por email su historia visual investigada y revisada, accesible mediante un enlace único. Añadir ejecución independiente del navegador y entrega al flujo central completo.

**Blocked by:** 04 — De una historia generada a una historia revisada y corregida.

- [ ] El envío inicia el trabajo asíncrono y la página confirma que el encargo fue recibido, sin exigir mantener la conexión.
- [ ] La cadena conserva lo necesario para completar planificación, investigación, storytelling, diseño y double check después de cerrar la página.
- [ ] Cada historia terminada queda disponible mediante un enlace único, estable y generado siguiendo buenas prácticas para dificultar la enumeración predecible.
- [ ] Cualquier persona con el enlace puede abrir y compartir la historia sin cuenta, contraseña ni códigos. No hay listados públicos y la publicación emite directivas de no indexación.
- [ ] El servidor envía el email cuando la historia está lista e incluye el enlace a ese artefacto disponible.
- [ ] Todos los emails se envían al destinatario fijo configurado en el entorno del servidor. Cambiarlo mediante configuración cambia el destino sin modificar código.
- [ ] La entrada conserva el único campo de texto; no se añaden cuentas, historial, campo de email ni paneles de seguimiento.
- [ ] Una prueba integrada cierra la página de entrada y comprueba que el encargo termina, que su enlace abre la historia correcta y que el email contiene ese mismo enlace.
- [ ] Un piloto profesional complejo, como el posicionamiento de la UE en IA frente a Estados Unidos y China, valida la cadena completa con agentes y búsqueda web reales, sus fuentes, la calidad narrativa, el comportamiento visual y las correcciones del double check.
- [ ] La expectativa inicial de 20–30 minutos no se convierte en timeout, presupuesto máximo ni garantía de plazo. Las políticas de evidencia inconclusa y recuperación de fallos siguen aplazadas.

## Criterio del reparto y dependencias

- 01 integra planificación e investigación hasta una respuesta verificable. 02 incorpora storytelling sobre esa evidencia. 03 convierte la narrativa en el artefacto visual. 04 incorpora su revisión y corrección. 05 entrega ese artefacto terminado de forma asíncrona.
- Los bloqueos describen el recorrido de cada entrega: 02 necesita evidencia de 01; 03 necesita la narrativa y storyboard de 02; 04 necesita el artefacto de 03; 05 entrega el resultado revisado de 04.
- Estas dependencias ordenan entregas completas; no afirman que sea técnicamente imposible preparar antes partes de la infraestructura o del correo.
- Investigación profunda, procedencia, datos propios y cuestionamiento de la premisa se incorporan en el recorrido inicial y se conservan en las etapas posteriores; no aparecen como mejoras opcionales separadas.
- La verificación se incluye en cada entrega y en el piloto completo de 05. No hay un ticket final dedicado únicamente a QA.
- El repositorio no tiene código existente que prefactorizar. El reparto se mantiene neutral respecto al framework, modelos, proveedores, almacenamiento y hosting.

## Tickets publicados

- [01: De una pregunta a una respuesta investigada con fuentes](issues/01-pregunta-respuesta-investigada.md)
- [02: De una pregunta investigada a una narrativa con storyboard](issues/02-narrativa-storyboard.md)
- [03: De la narrativa a una historia visual que se dibuja con el scroll](issues/03-historia-visual-scroll.md)
- [04: De una historia generada a una historia revisada y corregida](issues/04-double-check-correcciones.md)
- [05: Del encargo asíncrono a la historia terminada por enlace y email](issues/05-entrega-asincrona-enlace-email.md)
