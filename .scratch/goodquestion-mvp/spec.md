# GoodQuestion MVP: de una pregunta a una historia visual investigada

Status: resolved

El estado anterior corresponde al tracker de la primera implementación, no a
aceptación real de la recuperación. El plan de correcciones fue confirmado
en Q16–Q17 el 2026-10-02: [recovery-plan.md](recovery-plan.md). Los tickets
correctivos 06–10 y la revisión de Hanademi documentan el trabajo pendiente.

## Problem Statement

Profesionales de agencias, consultoras y divulgación necesitan investigar preguntas complejas, comprender lo que sostiene la evidencia y comunicar la respuesta para un análisis o una decisión posterior. Hoy ese trabajo exige reunir fuentes, contrastarlas, organizar el argumento y construir una presentación atractiva.

GoodQuestion debe condensar esa experiencia en un encargo sencillo: escribir una pregunta y recibir una historia visual investigada, lista para presentar directamente en una página web. La investigación profunda y las etapas de producción ocurren por dentro; el usuario no tiene que dirigirlas ni editar el resultado.

El valor central del producto es la combinación de rigor y narrativa visual. No basta con generar un informe acompañado de imágenes: el storytelling y los visuales que se dibujan al hacer scroll deben ayudar a comprender la respuesta.

## Solution

Una página permite escribir, en un único campo de texto, una pregunta, un briefing más extenso, contexto, audiencia, país de interés y datos propios pegados como tablas, CSV o números. No hay campo de email, cuentas ni preguntas aclaratorias posteriores.

Al enviar el encargo, una ejecución asíncrona realiza planificación, investigación, storyboard/storytelling, diseño y construcción de la historia web, y double check del storytelling y del diseño. El usuario puede cerrar la página. La expectativa inicial es que la producción pueda tardar unos 20–30 minutos; no es un límite de ejecución ni una garantía de plazo.

La investigación busca responder la pregunta, no confirmar su premisa. Puede descubrir que la premisa es incorrecta o que la respuesta depende de distintas dimensiones. Consulta fuentes primarias, estudios, estadísticas oficiales, informes, documentos de empresas y prensa, incluyendo fuentes que discrepen. Su alcance depende de la cobertura y el contraste de la evidencia, no de una cuota de páginas o sitios.

La historia final responde de forma agradable y comprensible. El agente encargado de la narrativa y el diseño decide su extensión, estructura y composición visual. El recorrido principal no reproduce todo el análisis. Las cifras conservan enlaces a sus fuentes; los desacuerdos relevantes, las proyecciones y la evidencia limitada se hacen visibles.

Cuando la historia está lista, se envía un email con su enlace único al destinatario fijo configurado en el entorno del servidor. Cualquiera que tenga el enlace puede abrirla y compartirla, sin contraseña ni código. Las historias no aparecen en listados públicos ni buscadores.

## User Stories

1. Como profesional de una agencia, consultora o equipo de divulgación, quiero convertir una pregunta en una historia visual investigada, para comprender un tema y comunicarlo con claridad.
2. Como profesional, quiero iniciar un encargo con una sola línea, para poder investigar sin preparar un formulario extenso.
3. Como profesional, quiero poder escribir un briefing de varios párrafos, para expresar una pregunta compleja con su contexto.
4. Como profesional, quiero indicar en el mismo texto para quién es la historia, para orientar su explicación a la audiencia que tengo en mente.
5. Como profesional, quiero indicar el país o ámbito geográfico de interés, para que la investigación se centre en el contexto de mi encargo.
6. Como profesional, quiero pegar tablas, CSV o números en el campo de texto, para aportar evidencia propia sin un flujo adicional de carga de archivos.
7. Como profesional, quiero que mis datos se utilicen como evidencia aportada, para que complementen la investigación sin convertirse automáticamente en toda la respuesta.
8. Como profesional, quiero enviar mi pregunta sin responder aclaraciones posteriores, para mantener la experiencia de una sola entrada.
9. Como profesional, quiero que se utilice el contexto disponible cuando omita el ámbito o periodo, para que el encargo pueda continuar sin interrumpirme.
10. Como profesional, quiero que la investigación cuestione la premisa de mi pregunta cuando corresponda, para evitar una presentación que confirme una conclusión equivocada.
11. Como profesional, quiero que una cuestión compleja se examine mediante distintas dimensiones relevantes, para evitar que un único indicador sustituya a toda la explicación.
12. Como profesional, quiero que se consulten estudios y publicaciones científicas pertinentes, para incorporar conocimiento investigado al análisis.
13. Como profesional, quiero que se consulten estadísticas oficiales y organismos internacionales, para apoyar las comparaciones en datos identificables.
14. Como profesional, quiero que se consulten informes, documentos de empresas y prensa cuando aporten información pertinente, para cubrir distintas partes de la pregunta.
15. Como profesional, quiero que se lean fuentes que contradigan la premisa o el argumento inicial, para que la historia represente la evidencia disponible.
16. Como profesional, quiero una investigación cuya profundidad dependa de lo que necesita la pregunta, para que no se detenga por haber alcanzado una cuota de fuentes.
17. Como profesional, quiero que las dimensiones centrales y las afirmaciones decisivas se contrasten, para poder sostener la explicación al presentarla.
18. Como lector, quiero abrir la fuente de cada cifra presentada, para comprobar su origen.
19. Como lector, quiero acceder al respaldo de las afirmaciones centrales, para evaluar la respuesta por mí mismo.
20. Como lector, quiero ver las dos posiciones cuando fuentes creíbles discrepen de forma relevante, para entender la tensión en la evidencia.
21. Como lector, quiero saber cuándo una cifra depende de una sola fuente, para interpretar su solidez.
22. Como lector, quiero distinguir proyecciones de mediciones, para no confundir expectativas con resultados observados.
23. Como lector, quiero reconocer qué evidencia procede del cliente, para entender su procedencia.
24. Como profesional, quiero investigar temas medidos sobre negocios, salud, países o carreras profesionales, para usar el producto en distintas preguntas sin exclusiones temáticas predeterminadas.
25. Como lector, quiero que la historia responda a la pregunta con una progresión narrativa clara, para comprender el argumento conforme avanzo.
26. Como lector, quiero que los visuales se dibujen o evolucionen al hacer scroll, para que el movimiento contribuya a la explicación.
27. Como lector, quiero que texto, visuales y animaciones estén coordinados, para seguir una historia coherente.
28. Como lector, quiero recorrer una respuesta elaborada en vez de todo el registro de investigación, para comprender el tema de forma agradable.
29. Como profesional, quiero que el agente decida la extensión y el formato adecuados a la pregunta, para que la historia no esté forzada a una duración o plantilla obligatoria.
30. Como profesional, quiero presentar la historia directamente en su página web, para comunicarla sin reconstruir una presentación.
31. Como profesional, quiero que la investigación continúe aunque cierre la página de entrada, para no tener que esperar dentro de la aplicación.
32. Como responsable del MVP, quiero configurar un destinatario fijo en el entorno del servidor, para recibir todos los encargos sin pedir correos a los usuarios.
33. Como responsable del MVP, quiero cambiar ese destinatario mediante configuración, para hacerlo sin modificar el código.
34. Como destinatario del MVP, quiero recibir un email cuando una historia esté terminada, para saber que puedo abrirla.
35. Como destinatario del MVP, quiero encontrar el enlace único de la historia en ese email, para acceder directamente al resultado.
36. Como lector, quiero abrir la historia sin crear una cuenta ni introducir códigos o contraseñas, para consumirla con un solo enlace.
37. Como profesional, quiero reenviar el enlace a otras personas, para compartir la presentación sin un flujo de permisos.
38. Como responsable del MVP, quiero que los enlaces sigan buenas prácticas de generación, para identificar cada historia y dificultar su descubrimiento por enumeración.
39. Como profesional, quiero que las historias no aparezcan en listados públicos ni buscadores, para que se distribuyan mediante sus enlaces.
40. Como profesional, quiero que el storytelling reciba un double check antes de la entrega, para detectar y corregir problemas en la respuesta y su presentación narrativa.
41. Como profesional, quiero que el diseño y las animaciones reciban un double check antes de la entrega, para obtener una historia web que funcione y se pueda presentar.
42. Como profesional, quiero que las correcciones de storytelling y diseño ocurran automáticamente, para no tener que editar ni aprobar etapas intermedias.
43. Como responsable del MVP, quiero que los agentes trabajen sin presupuestos máximos impuestos por etapa, para priorizar la calidad de la primera versión.
44. Como responsable del MVP, quiero validar el flujo completo con investigación real, para comprobar que el producto entrega historias y no solamente una demostración visual.
45. Como profesional, quiero que un plan de investigación se construya a partir de mi pregunta, para que una cuestión compleja se divida en aspectos que puedan investigarse.
46. Como profesional, quiero que la investigación siga el plan elaborado, para que la historia final responda a las partes relevantes de mi pregunta.
47. Como profesional, quiero que el agente de investigación use herramientas de búsqueda web, para que la historia se apoye en información y fuentes reales disponibles en la web.
48. Como profesional, quiero que la historia se construya a partir de la evidencia reunida siguiendo ese plan, para que la respuesta refleje la investigación realizada.

## Implementation Decisions

- **Estado actual del repositorio:** existe una primera implementación cuya investigación y presentación no satisfacen la aceptación real. La revisión está en `hanademi-review.md` y `recovery-design.md`; se adopta recuperación selectiva según el plan confirmado, preservando la implementación anterior y el historial de los tickets.
- **Vocabulario de esta especificación:** un encargo es el texto enviado para investigar; una historia visual es el artefacto web final; una fuente es su origen documental; evidencia es la información utilizada para responder. Estas expresiones describen el alcance y no introducen un modelo de datos obligatorio.
- **Interfaz de entrada:** un único campo de texto y una acción de envío. El mismo campo acepta pregunta, contexto y datos pegados. El destino del email no es un dato de entrada del usuario. No se acuerda una carga de archivos separada.
- **Contexto del encargo:** utilizar primero el contenido explícito del texto. Cuando falte contexto geográfico o temporal, la intención es inferirlo de la metadata disponible, por ejemplo ubicación de la petición y fecha actual. No hay perfiles guardados, porque el MVP no tiene cuentas. La precisión, el fallback y la evaluación de estas inferencias quedan aplazados; no deben convertirse en preguntas aclaratorias.
- **Ejecución asíncrona:** el trabajo continúa en el servidor independientemente de la página y de la conexión del navegador. Conservar la historia, su evidencia y metadatos para acceso por enlace y trazabilidad. Q17 excluye guardar avances para esperar cuota y reanudar, y recuperación automática desde checkpoints.
- **Orquestación central:** el producto coordina agentes y herramientas en una cadena dependiente: planificación de la pregunta → investigación web guiada por ese plan → organización de evidencia → storyboard/storytelling → diseño y construcción de la historia web → double check del storytelling y diseño → entrega. Cada etapa recibe el resultado pertinente de las anteriores. Producir esta cadena funcional es el objetivo principal del MVP.
- **Plan de investigación:** el agente de planificación convierte la pregunta y su contexto en un plan que orienta la búsqueda posterior. El plan es parte del proceso interno; no se ha acordado que se presente como un artefacto aparte al usuario.
- **Herramientas de búsqueda web:** el agente de investigación invoca búsqueda y lectura de fuentes mediante Exa Auto y sus herramientas de contenido. Debe recibir contenido realmente consultado, no solo títulos y URLs. La investigación real es requisito central; fixtures quedan para pruebas explícitas.
- **Investigación real:** el agente consulta información externa pertinente usando las herramientas disponibles y construye la respuesta a partir de lo encontrado en relación con el plan. No se acepta una investigación ficticia o preparada manualmente como sustituto del funcionamiento del producto.
- **Cierre de investigación:** cubrir las dimensiones centrales, contrastar las afirmaciones decisivas y documentar las lagunas relevantes. Mil páginas y trescientos sitios expresaban ambición, no mínimos, máximos ni una promesa comercial. No se promete exhaustividad universal.
- **Neutralidad ante la premisa:** investigar la pregunta y permitir que la respuesta la corrija. En el ejemplo sobre UE, Estados Unidos y China en IA, no asumir que una cifra de inversión demuestra por sí sola todo el posicionamiento de un ecosistema o sus laboratorios.
- **Procedencia y matices:** conservar enlaces de las cifras y respaldo identificable de las afirmaciones centrales; representar desacuerdos relevantes entre fuentes creíbles y distinguir mediciones, proyecciones y cifras con una sola fuente.
- **Datos propios:** tratarlos como evidencia aportada por el cliente. No se implementa en este MVP una política avanzada de confianza, validación o prevalencia frente a otras fuentes.
- **Diseño del artefacto:** el agente determina la longitud, el storyboard y las formas visuales apropiadas. El scroll y los visuales que se construyen con él son parte esencial de la narrativa. No hay duración de lectura, número de escenas ni plantilla obligatorios.
- **Presentación:** el resultado debe responder la pregunta de forma comprensible y agradable y estar listo para presentarse en la web. No debe convertirse en el recorrido íntegro del análisis interno.
- **Double check acotado en responsabilidad:** revisa storytelling y diseño contra evidencia y capturas de estados renderizados. Emite correcciones específicas, reconstruye y vuelve a revisar; no termina por un contador editorial ni aprueba automáticamente al agotarlo. No reabre investigación. El objetivo es entregar el artefacto corregido, sin aprobación humana por historia.
- **Autonomía:** no hay edición humana, aprobación editorial intermedia ni aclaraciones del cliente. Los agentes de cada etapa disponen de libertad para mejorar la calidad. No se impone un presupuesto máximo de coste, fuentes, iteraciones o tiempo por etapa como requisito de este MVP.
- **Plazo orientativo:** 20–30 minutos describe la expectativa inicial de espera. No es un timeout ni un SLA. La longitud del recorrido final es una decisión del agente y no se deduce del tiempo de producción.
- **Destinatario fijo:** el servidor obtiene de una variable de entorno el correo al que envía todas las historias terminadas. En desarrollo puede configurarse mediante un archivo de entorno. El nombre concreto de la variable queda a la implementación. El navegador no decide ni proporciona el destinatario.
- **Entrega:** enviar mediante Resend desde el servidor al terminar, incluyendo el enlace de la historia ya disponible. Configurar destinatario fijo y remitente permitido mediante `.env`.
- **Enlace:** cada historia tiene una dirección única y estable que permite abrirla sin autenticación. La implementación elige un identificador siguiendo buenas prácticas de programación, incluida resistencia a enumeración predecible. Cualquiera que tenga el enlace puede acceder y compartirlo; no se promete confidencialidad mediante autenticación.
- **Descubrimiento:** no ofrecer listados públicos de historias y emitir directivas de no indexación en su publicación. No indexar es un requisito de distribución, no un mecanismo de control de acceso.
- **Stack de recuperación confirmado:** TypeScript/Node, LangGraph JS e integración OpenRouter de LangChain; React/shadcn para interfaz y base visual, con libertad para composiciones y código específicos por historia. SQLite y archivos para metadatos, historias y evidencia local. El hosting no está seleccionado.
- **Modelos:** en desarrollo todos los agentes usan `qwen/qwen3.8-27b:free` como principal y `openai/gpt-6-luna` como fallback de pago barato elegido por el usuario. Q17 autoriza ese fallback para continuar ante fallo o cuota agotada del gratuito; no guardar avances para esperar y reanudar. Configuración por etapa disponible para producción; registrar modelo efectivo y coste. Errores técnicos observables, sin fallback a mocks ni contenido predeterminado.

## Testing Decisions

- **Prueba principal del producto:** iniciar un encargo y comprobar que la orquestación de agentes crea un plan, investiga la pregunta con herramientas de búsqueda web siguiendo ese plan, pasa la evidencia al storytelling y diseño, realiza el double check y produce una historia visual utilizable. El email es una notificación complementaria; no mide el valor principal del MVP.
- **Buen test:** comprobar comportamiento observable de esa cadena y la relación entre sus resultados: la investigación responde al plan; el storytelling usa la evidencia; el double check se aplica al storytelling y diseño; el artefacto final es coherente con la evidencia y funciona al recorrerlo. No limitarse a comprobar que se envió un email o que existe una página.
- **Partes cubiertas en la prueba de orquestación:** inicio desde la pregunta, paso del plan a la búsqueda web, uso de resultados de búsqueda en la investigación, transferencia de la evidencia a storytelling y diseño, corrección de problemas en el double check y producción del artefacto final con fuentes enlazadas y visuales que se desarrollan con el scroll. Se comprueba el flujo coordinado completo como comportamiento del producto.
- **Pruebas repetibles:** controlar las herramientas externas de búsqueda en la prueba automatizada principal con resultados conocidos, manteniendo real la orquestación y el paso de trabajo entre etapas. Comprobar qué hallazgos relevantes provienen de esos resultados y cómo aparecen respaldados en la historia. No sustituir la validación del producto por una demo con investigación precargada.
- **Prueba de investigación real:** ejecutar además el mismo flujo con acceso real a herramientas de búsqueda web para comprobar que el agente puede buscar y consultar fuentes disponibles, no solo procesar fixtures. Una validación de aceptación debe revisar la investigación y la calidad de la historia; no es necesario imponer cuota fija de fuentes.
- **Entrega por email:** verificar de forma secundaria que, una vez terminado el artefacto, se envía el enlace al destinatario fijo configurado. Mantener el email fuera de la prueba principal de valor para que un proveedor de correo no oculte fallos de planificación, investigación, storytelling, diseño u orquestación.
- **Entrada:** comprobar un encargo breve y otro con contexto, audiencia, país y CSV pegado. Comprobar que no existe un campo de email ni pasos de aclaración. Los datos aportados deben llegar al resultado con su procedencia identificable.
- **Independencia del navegador:** enviar un encargo, cerrar la página de entrada y comprobar que aun así termina y produce el efecto de entrega. No esperar 20–30 minutos en una prueba automatizada ni imponer ese plazo como criterio de éxito.
- **Destinatario fijo:** con una configuración de prueba, comprobar que el email saliente va al destinatario configurado e incluye el enlace del resultado. Cambiar la configuración y comprobar el nuevo destinatario. El texto del encargo no actúa como dirección de entrega.
- **Publicación y acceso:** abrir el enlace recibido sin autenticación ni códigos; comprobar que distintas historias reciben enlaces distintos, que el resultado permanece accesible después de cerrar la entrada y que no se requiere aprobación humana para su entrega.
- **No indexación ni listados:** comprobar las directivas emitidas por la página o respuesta publicada y la ausencia de un listado público. No afirmar que una prueba puede garantizar el comportamiento de todos los buscadores externos.
- **Evidencia en el resultado:** utilizar resultados de búsqueda controlados para un caso cuya premisa sea cuestionable y cuyas fuentes discrepen, incluyendo una proyección, una medición y una cifra con una sola fuente. Comprobar que la investigación aprovecha el material relevante del plan y que la historia distingue estos casos y conserva enlaces verificables. No afirmar que el número de enlaces demuestra la calidad de la investigación.
- **Correcciones de double check:** preparar un caso controlado con un defecto visible de storytelling o diseño y comprobar que el artefacto entregado lo corrige. La comprobación debe mirar el resultado final; no exigir una estructura interna concreta para los mensajes entre agentes. No ampliar este caso a una devolución a investigación.
- **Scroll y presentación:** comprobar en navegador que el desplazamiento construye o transforma visuales en coordinación con la narrativa y que el contenido esencial se puede recorrer y presentar. Una animación decorativa aislada no demuestra por sí sola el requisito de storytelling visual.
- **Validación real de aceptación:** ejecutar la cadena completa con agentes y herramientas reales, incluida la búsqueda web, y revisar que el plan conduzca la investigación, la evidencia sustente la narrativa, el double check revise storytelling y diseño, y la presentación funcione al hacer scroll. La pregunta sobre el posicionamiento de UE en IA frente a Estados Unidos y China sirve como caso inicial sin prescribir su conclusión. Esta validación de producto no añade una aprobación humana a cada encargo de la aplicación.
- **Calidad no reducible a aserciones:** una revisión visual y editorial del piloto debe evaluar si la historia responde, explica matices y resulta agradable de presentar. Las pruebas deterministas pueden verificar mecánica y evidencia controlada, pero no demostrar por sí solas la verdad o atractivo de cualquier historia.
- **Prior art de recuperación:** existen pruebas, rutas, identificadores, parser y adaptadores de la primera implementación. Reutilizar las piezas que superen revisión según `recovery-plan.md`; los mocks y las pruebas antiguas no acreditan investigación ni aceptación visual reales. La prueba principal sigue siendo el flujo integrado y el piloto real de los tickets correctivos.

## Out of Scope

- Cuentas, autenticación, perfiles persistentes e historial de encargos.
- Capturar el email del usuario, elegir destinatarios por encargo o enviar el resultado al correo del cliente.
- Paneles, páginas de progreso o seguimiento del estado para el cliente.
- Preguntas aclaratorias, formularios sucesivos o intervención del usuario entre etapas.
- Edición posterior de la historia, exportaciones a PowerPoint u otros formatos, y aprobación editorial antes de entregar cada encargo.
- Contraseñas, códigos de acceso, permisos por destinatario y otros controles de acceso sobre el enlace compartible.
- Listados públicos de historias e indexación deliberada en buscadores.
- Una duración fija de lectura, un número fijo de escenas o un formato visual obligatorio.
- Una cuota fija de páginas o sitios investigados, una promesa de consultar toda la información existente o límites de presupuesto por etapa.
- Devoluciones desde double check a la investigación o una auditoría independiente de investigación dentro de esa etapa.
- Una política avanzada para validar datos del cliente y resolver su fiabilidad o prevalencia cuando entren en conflicto con otras fuentes.
- Una política exhaustiva de inferencia geográfica o temporal y de fallback cuando la metadata sea insuficiente o incorrecta.
- Una política exhaustiva ante evidencia que no permita una conclusión firme. La corrección editorial sí está incluida: trabajar hasta entregar el artefacto corregido, sin máximo editorial ni PASS ficticio.
- Una experiencia completa de recuperación y notificación de encargos fallidos, checkpoints y reanudación por cuota. Q17 resuelve la continuidad del modelo mediante fallback de pago; no promete disponibilidad ilimitada de proveedores.
- Carga de archivos separada, edición del material aportado o un repositorio de datos propios.
- Elegir o instalar el stack técnico, implementar la aplicación o desplegarla como parte de la escritura de esta especificación.

## Further Notes

- Esta especificación sintetiza el alcance confirmado en la conversación, incluida la corrección final que elimina el campo de email y fija el destinatario mediante configuración de entorno.
- La sencillez externa es una condición del producto: escribir el encargo y recibir la historia. La complejidad interna de agentes no debe convertirse en decisiones que el usuario tenga que gestionar.
- El objetivo es comprender y comunicar para un análisis o decisión posterior. El producto no debe investigar para confirmar automáticamente la conclusión sugerida por el texto.
- El agente de storytelling y diseño tiene autonomía editorial y visual. La calidad del recorrido importa más que exponer toda la investigación o cumplir una duración prefijada.
- La ausencia de límites de presupuesto no es garantía de infalibilidad. Q17 resuelve el fallback de modelo y excluye recuperación con guardado y reanudación; una política exhaustiva ante evidencia inconclusa y fallos persistentes sigue fuera del alcance acordado.
- El enlace es compartible y no requiere cuentas. No aparecer en buscadores o listados no impide que quien reciba el enlace lo reenvíe.
- El tracker del proyecto es local en Markdown. El estado `ready-for-agent` corresponde a la publicación de esta spec según la skill invocada; no acredita implementación, despliegue, pruebas ejecutadas ni resolución de las políticas aplazadas.
