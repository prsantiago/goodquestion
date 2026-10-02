# GoodQuestion MVP: revisión de la primera implementación

Fecha: 2026-10-02

Registro de la entrevista `grill-with-docs`. Las propuestas y preguntas abiertas
no son decisiones aceptadas ni autorización para reimplementar o borrar código.
La referencia de producto sigue siendo [spec.md](spec.md).

El siguiente trabajo concreto está confirmado en [recovery-plan.md](recovery-plan.md):
recuperación selectiva, integración real, investigación, presentación,
revisión y aceptación. Q16 confirma ese alcance; Q17 actualiza el fallback
según el estado vigente descrito a continuación.

## Estado vigente tras Q16–Q17

Durante desarrollo, todos los agentes usarán el mismo modelo gratuito principal
de OpenRouter, inicialmente `qwen/qwen3.8-27b:free`. El usuario proporcionará
la lista de modelos permitidos para fallback, incluyendo un modelo de pago
barato para continuar cuando falle el gratuito; se eligió `openai/gpt-6-luna`.
No corresponde al implementador agregar alternativas por su cuenta.
En producción se mantiene la configuración por etapa. El usuario pondrá las
claves en `.env`; todavía no están configuradas.

Q16 confirma el plan de recuperación. Q17 autoriza el fallback de pago barato
y rechaza guardar avances para esperar cuota y reanudar. No se implementarán
checkpoints o reanudación por cuota. Se mantienen historias publicadas,
fuentes, capturas y métricas para acceso y trazabilidad. Las rondas inferiores
son historia de la entrevista; sus propuestas anteriores no prevalecen sobre
este estado vigente.

## Necesidades expresadas por el usuario

- Probar el MVP con LLM e investigación web reales y las credenciales necesarias.
- Participar en la elección de la biblioteca LLM y la API de búsqueda web.
- Obtener un frontend bello y una Historia Visual con calidad de presentación.
- Revisar si merece conservarse la implementación; borrar `src/` es una
  posibilidad planteada, todavía no una decisión.
- Resultado señalado: `http://localhost:3000/s/Cq__XyZzQlpoacpL6RGVbtyE`.

## Hechos comprobados en el repositorio

1. La spec exige investigación real, herramientas web y aceptación con el flujo
   completo real. Proveedores, SDK y stack quedaron abiertos.
2. El ADR [0001](../../docs/adr/0001-stack-and-architecture.md) figura como
   `Accepted` y selecciona TypeScript, Node y una cadena de clases con adaptadores,
   además de HTML/CSS/JavaScript nativos. Su aceptación debe contrastarse con el
   usuario; el estado escrito no demuestra por sí solo su conformidad.
3. `src/server/main.ts` selecciona búsqueda y consulta simuladas cuando no
   encuentra claves de búsqueda; deja el modelo sin configurar cuando no
   encuentra credenciales LLM. Siempre conecta `MockEmailTransport` y
   `InMemoryJobStore`.
4. Existen adaptadores reales escritos con `fetch`, pero `package.json` no
   incluye una biblioteca LLM o de agentes. La existencia del adaptador no
   demuestra aceptación real del producto.
5. `src/agents/researcher.ts` incluye conclusiones específicas sobre inversión,
   talento y modelos europeos. Su llamada LLM recibe un resumen de hasta ocho
   títulos, dominios y URLs, sin el texto consultado de las fuentes.
6. `src/agents/planner.ts` captura fallos del modelo y continúa con reglas
   deterministas. Un resultado entregado no demuestra que esa etapa usó el LLM.
7. `src/agents/storyteller.ts` pide explícitamente cinco escenas y restringe los
   tipos visuales a un catálogo. `src/agents/builder.ts` construye la página con
   una composición programada. Esto limita la autonomía visual descrita en la
   spec y requiere revisión.
8. `src/agents/doublecheck.ts` comprueba referencias a cifras, atributos y
   fragmentos HTML. Esas comprobaciones no demuestran calidad editorial ni
   funcionamiento visual en un navegador.
9. Los tickets 01, 03 y 05 figuran como resueltos y marcan criterios de aceptación
   real o en navegador. Sus comentarios citan pruebas con fixtures y aserciones
   de integración, sin aportar evidencia suficiente de esas aceptaciones.
10. El navegador no está disponible en esta sesión. No se ha inspeccionado el
    renderizado de la URL; la valoración estética del usuario queda registrada
    como su evaluación, no como una observación visual independiente.
11. `git status --short` muestra los documentos y la implementación como archivos
    sin seguimiento. Antes de cualquier descarte hay que preservar una copia
    recuperable; no se ha borrado ni modificado código durante esta entrevista.

## Árbol de decisiones

### Respuestas de la primera ronda

- **Q1:** elegir lo que salga más barato y evaluar qué se puede rescatar. No se
  acuerda borrar todo. Falta precisar cómo ponderar coste de reconstrucción,
  operación y mantenimiento.
- **Q2:** el LLM debe proceder de **OpenRouter**. El usuario esperaba
  **LangGraph** para orquestar planificación, investigación, storytelling,
  diseño y double check. Se registra LangGraph como preferencia de arquitectura;
  aún falta concretar integración, modelos y persistencia.
- **Q3:** comparar **Tavily** y **Exa** según coste y rendimiento. No hay ganador
  elegido ni benchmark real ejecutado.
- **Q4:** **Hanademi** es la referencia base; se requieren visuales llamativos y
  componentes bellos, con **shadcn/ui u otro framework**. Falta decidir cuánto
  código y composición puede crear el agente para cada Historia Visual.
- **Q5:** aceptación mediante ejecución real completa, según la recomendación
  de la primera ronda: LLM y búsqueda reales, evidencia consultable, costes y
  duración registrados y revisión narrativa/visual en navegador. Parsear el
  encargo y rellenar un template no demuestra ese comportamiento.

La spec original sigue rigiendo las decisiones no reabiertas. La revisión del
piloto es una actividad de desarrollo, no intervención humana por encargo.
El ADR 0001 entra en revisión por el cambio de dirección de orquestación y
frontend; aún no se declara sustituido por una arquitectura completa.

- Recuperación
  - Q1: conservar spec/tickets como base y decidir entre reimplementación,
    reparación o conservación selectiva de piezas.
  - Depende de Q1: alcance del descarte, copia recuperable y tratamiento del ADR.
- Servicios reales
  - Q2: preferencias de biblioteca LLM, proveedor y cuentas disponibles.
  - Depende de Q2: comparación documentada, elección de modelos por etapa,
    configuración de credenciales y prueba real de integración.
  - Q3: preferencias y acceso disponible para búsqueda y consulta de fuentes.
  - Depende de Q3: proveedor, extracción de páginas/documentos y comprobación
    del acceso a contenido utilizable como evidencia.
- Calidad visual
  - Q4: referencias visuales y cualidades concretas que definen el objetivo.
  - Depende de Q4: libertad del constructor, dirección visual del piloto y
    criterios de revisión en navegador.
- Aceptación
  - Q5: demostración concreta que permite considerar terminado el MVP.
  - Depende de Q2/Q3/Q4/Q5: piloto real, evidencia persistente de ejecución,
    revisión editorial/visual y corrección documentada del tracker.

## Evaluación de rescate

La ruta propuesta es sustitución selectiva. No hay una estimación comprobada de
horas o dinero; el ahorro esperado proviene de conservar piezas independientes
de los defectos del producto, sin mantener el núcleo que los genera.

| Tratamiento propuesto | Piezas | Condiciones |
| --- | --- | --- |
| Conservar | Generación de identificadores, comportamiento noindex, ausencia de listados y pruebas de entrada/publicación | Revisar al integrar la nueva presentación |
| Conservar para pruebas | Mocks y almacenamiento en memoria | Configuración explícita; no usarlos como fallback ni evidencia de aceptación real |
| Adaptar | Rutas HTTP y contratos de encargo, evidencia y fuentes | Validación en ejecución, desacoplar del pipeline actual y añadir evidencia consultada |
| Adaptar | Parser | Conservar encargo completo; no dejar que heurísticas de CSV o pregunta recorten la información recibida por el planificador |
| Sustituir | Planificador, investigador, storyteller, constructor, double check y orquestador actuales | Agentes reales, grounding y diseño específico; sin conclusiones precocinadas |
| Rediseñar | Contratos de storyboard y artefacto | No perpetuar catálogo visual cerrado, cinco escenas o CSS/JS inline obligatorios |
| Sustituir en ejecución real | Almacenamiento en memoria y selección automática de mocks | Estado y artefactos persistentes; errores observables |
| Evaluar según proveedor | Búsqueda, consulta y email | Reutilizar interfaces o mapeos útiles; no dar por validados los transportes reales |

El parser conserva el texto completo en `rawText`, pero el prompt actual del
planificador no recibe ese campo ni el contenido de los datos aportados. El
texto completo debe ser la entrada canónica del nuevo proceso.

La prueba de `tests/unit/model-adapter.test.ts` que entrega un mock vacío y
espera PASS puede satisfacerse mediante fallbacks. No debe contar como prueba
de éxito del modelo. Las aserciones de HTML tampoco sustituyen navegación real.

## Propuestas pendientes de respuesta

- Preservar el estado actual y evaluar las piezas antes de descartar `src/`.
- Exigir un modo real explícito que no sustituya fallos o credenciales ausentes
  por contenido simulado. Mantener fixtures para pruebas automatizadas.
- Acordar referencias y criterios visuales antes de reimplementar el constructor.
- Separar evidencia de pruebas deterministas y aceptación real en los tickets.
- Mantener la experiencia autónoma de un único encargo, sin edición humana ni
  aprobación por historia dentro del producto. La revisión del piloto durante
  el desarrollo no añade un paso editorial a cada ejecución.

Las respuestas se registrarán aquí conforme se acuerden. El glosario se
actualizará si aparecen términos de dominio resueltos; se crearán ADRs solo
cuando exista una decisión con alternativas y consecuencias duraderas.

## Investigación documental de la segunda ronda

- [Tavily vs Exa](search-provider-comparison.md): tarifas oficiales y escenarios
  comparables, con contenido incluido cuando el endpoint lo permite.
- [Orquestación y visuales](orchestration-visual-research.md): integración
  OpenRouter/LangGraph JS, persistencia y alternativas de artefacto visual.

Propuesta técnica: conservar TypeScript, adoptar LangGraph JS y la integración
`@langchain/openrouter`, e incorporar React/shadcn para interfaz y componentes
compartidos. El diseño central y el motor de construcción de historias quedan
pendientes de Q6; shadcn no define el recorrido narrativo.

Propuesta de búsqueda: iniciar el piloto con Exa `auto`. Su tarifa publicada
es $0.007 por búsqueda de hasta diez resultados, frente a $0.008 de Tavily
basic y $0.016 de advanced en PAYGO. Tavily permite contenido completo dentro
de Search; no se presume que Extract sea obligatorio. Exa Instant cuesta
$0.004 por búsqueda. La superioridad en calidad o rendimiento no se ha medido.
Estas cifras son coste de búsqueda, no coste total por historia. Fuentes y
matices de contenido/facturación están en el documento comparativo.

### Preguntas de la segunda ronda: Q6–Q11

- **Q6 — Libertad visual:** composición mediante primitivas, código React/SVG
  por historia o combinación. Propuesta: base compartida con libertad para
  generar composiciones y visuales específicos cuando sean necesarios.
- **Q7 — Modelos:** preferencias concretas o selección propuesta por etapa.
  Propuesta: empezar con un modelo capaz como referencia y optimizar después
  con evidencia de coste/calidad; no se fija todavía un modelo ni presupuesto.
- **Q8 — Búsqueda:** aceptar Exa auto como primer proveedor piloto o preferir
  Tavily/comparación real de ambos. Propuesta: Exa auto provisional.
- **Q9 — Disponibilidad:** cuentas/créditos OpenRouter y búsqueda, y proveedor
  de correo disponible. No solicitar valores de claves en la conversación.
- **Q10 — Piloto:** confirmar el encargo inicial de la spec sobre UE/EE.UU./China
  o aportar otro; una pregunta de un tema distinto comprobará adaptabilidad.
- **Q11 — Revisión fallida:** decidir si se entrega un artefacto que no supera
  double check. Propuesta: conservar trabajo y diagnóstico, sin anunciar una
  historia terminada que no pasó. El tratamiento completo de recuperación y
  notificación permanece fuera de esta propuesta mínima.

No se han ejecutado llamadas de pago, instalado dependencias, borrado archivos
ni implementado cambios de aplicación durante esta ronda.

## Respuestas de la segunda ronda y nuevas referencias

- **Q6:** el usuario necesita entender las implicaciones de las alternativas
  visuales antes de elegir. La estrategia de generación sigue abierta.
- **Q7:** usar un modelo gratuito de OpenRouter durante desarrollo; permitir
  configurar modelos distintos por etapa en producción. No se acepta la
  propuesta anterior de comenzar con un modelo de pago.
- **Q8:** buscar un proveedor de búsqueda con plan gratuito. Si no hay una
  opción adecuada, Exa Auto es la preferencia. No se ha seleccionado proveedor
  definitivo.
- **Q9:** ya existe cuenta OpenRouter; no existe cuenta Exa ni proveedor de
  correo. Brevo y Resend son candidatos, no decisiones aceptadas.
- **Q10:** se confirma el piloto sobre posicionamiento de UE/EE.UU./China en IA.
- **Q11:** el double check debe enviar las correcciones a storytelling y diseño
  y continuar hasta entregar un artefacto. Se rechaza terminar sin artefacto
  por agotar un contador editorial. No hay límite de uso impuesto por el
  producto. Los fallos o cuotas externas requieren tratamiento técnico y no
  deben convertirse en investigación simulada ni aprobación automática.

Referencias concretas aportadas por el usuario:

- Método: <https://hanademi.com/decks/thesis-there-is-a-gap-between-the-stated-20261002-022627/making/>
- Resultado: <https://hanademi.com/decks/thesis-there-is-a-gap-between-the-stated-20261002-022627/>

El usuario requiere seguir ese know-how y calidad visual para el MVP. Sigue
pendiente leer y comparar esas páginas específicas; no se sustituye su método
por el de otra historia de Hanademi.

Investigación documental complementaria (no constituye selección de proveedor):

- [Desarrollo con OpenRouter gratuito](openrouter-free-development.md).
- [Planes gratuitos de búsqueda y correo](free-search-email-options.md).

### Reintento de comparación en Browser/Chrome

El usuario pidió reintentar con ambos plugins y comparar las dos referencias
con `http://localhost:3000/s/Cq__XyZzQlpoacpL6RGVbtyE`.

El intento previo con Browser integrado informó que `iab` no estaba disponible.
En el nuevo intento con Chrome, el controlador falla antes de ejecutar la
conexión: `failed to start Node runtime: No such file or directory (os error 2)`.
El mismo error impide obtener el diagnóstico del navegador. Node sí está
presente en el shell; esto no permite determinar la causa del fallo del
controlador. No se ha confirmado si falta una extensión o una sesión conectada.

No se abrió ninguna de las tres páginas en este reintento. La comparación
visual y de scroll permanece pendiente; no se presentan inferencias del código
como observaciones de la interfaz renderizada.

### Comparación finalmente realizada en Chrome

El usuario restableció Chrome y se abrieron las tres URLs en pestañas nuevas.
La revisión observó directamente escenas locales vacías, gráficos sin datos,
ausencia total de enlaces a fuentes y discrepancia entre cuatro escenas reales
y cinco anunciadas. Se recorrieron estados de la referencia y se leyó su making
of, incluida la revisión con capturas y redibujado de capítulos.

Los resultados, límites de la inspección, capturas e implicaciones de Q6 están
en [hanademi-review.md](hanademi-review.md). Allí se proponen cambios para el
double check de storytelling/diseño: revisar cada estado renderizado, emitir
correcciones comprobables y volver a evaluar el artefacto, sin contador
editorial fijo y sin devolver a investigación. En ese momento seguían abiertas
Q6, selección de modelo gratuito, búsqueda y correo.

### Dirección visual aceptada tras la revisión

El usuario respondió «ok, me parece» a la recomendación de conservar una base
compartida de componentes y permitir visuales propios por historia, con
compilación y revisión de cada artefacto. **Q6 queda resuelta en esa dirección**;
no se limita el constructor al catálogo actual. Se registra la decisión en
[ADR 0002](../../docs/adr/0002-visual-story-generation-and-rendered-review.md).

También se acepta incorporar al circuito los criterios de revisión observados:
capturas por estado, coherencia entre texto/visual/evidencia, correcciones
comprobables y nueva revisión. Las selecciones de proveedor o modelo no quedan
resueltas por esa aceptación.

### Frontera siguiente: Q12–Q15

- **Q12 — Modelo gratuito de desarrollo:** propuesta `qwen/qwen3.8-27b:free`,
  publicado por OpenRouter con herramientas, JSON Schema e imágenes. La prueba
  real de capacidades y calidad sigue pendiente. Mantener modelos configurables
  por etapa para producción.
- **Q13 — Búsqueda gratuita:** propuesta Exa Auto con saldo mensual gratuito;
  Tavily también ofrece cuota gratuita recurrente. Selección pendiente.
- **Q14 — Email:** propuesta Resend, cuyo dominio de pruebas puede enviar un
  email real al correo de la cuenta. Otro destinatario requiere dominio propio
  verificado. Brevo es alternativa. Selección pendiente.
- **Q15 — Agotamiento de cuota externa:** propuesta conservar estado y retomar
  cuando haya cuota/disponibilidad, sin cambiar automáticamente a servicios de
  pago, mocks o una aprobación editorial ficticia. La cuota externa no se
  convierte en un máximo de correcciones impuesto por el producto.

Los hechos y fuentes están documentados en `openrouter-free-development.md` y
`free-search-email-options.md`. Modelo, tarifas Exa y restricción de destinatario
Resend se volvieron a consultar en sus páginas oficiales en esta ronda.

### Respuestas Q12–Q15 y alcance del cambio de modelo gratuito

- **Q12 aceptada:** `qwen/qwen3.8-27b:free` como modelo inicial de desarrollo,
  con posibilidad de configurar modelos distintos por etapa en producción.
  La aceptación de la elección no sustituye la prueba real de capacidades.
- **Q13 aceptada:** Exa Auto para búsqueda real.
- **Q14 aceptada:** Resend para correo. La cuenta, credencial y remitente de
  prueba o dominio verificado aún deben prepararse para la ejecución real.
- **Q15:** el usuario desea cambiar a otro LLM gratuito cuando se agote el
  primero y pregunta si las cuotas son por cuenta o por modelo. Se registra
  esa preferencia; todavía no acepta la espera ante una cuota global agotada.

Verificación oficial: el contador diario de solicitudes gratuitas de OpenRouter
es compartido a nivel de cuenta; cambiar de modelo o clave no lo reinicia.
Existen además límites y saturación específicos del modelo/proveedor: para
esos casos sí puede servir un modelo alternativo gratuito. OpenRouter admite
una lista ordenada de modelos de respaldo. Esa lista deberá contener solo
modelos gratuitos compatibles con las herramientas, formato y visión que
requiera la etapa; se registrará el modelo realmente utilizado.

Fuentes consultadas de nuevo:
[Límites](https://openrouter.ai/docs/api_reference/limits) y
[Model Fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks).

**Única decisión pendiente de Q15:** cuando se agote la cuota compartida,
se propone guardar el avance, informar que espera cuota y reanudar
automáticamente cuando se restablezca. No se da esa propuesta por aceptada.

### Aclaración posterior de Q15: lista de fallback definida por el usuario

El usuario especifica que él proporcionará la lista de modelos gratuitos para
fallback y que, por ahora, todos los agentes usarán el mismo LLM gratuito.
Se corrige la interpretación de que el implementador debe seleccionar por
su cuenta modelos de respaldo. La configuración debe permitir la lista del
usuario, sin agregar modelos ajenos a ella. La selección de alternativas
queda pendiente de esa lista; no se inventan candidatos como decisión aceptada.

Esta aclaración resuelve quién define el fallback, pero no constituye
aceptación de la propuesta anterior de reanudación automática por cuota global.
No se han modificado código ni configuración de ejecución.

### Cierre de la entrevista: Q16–Q17

- **Q16 aceptada:** el plan refleja el objetivo del usuario. Queda confirmada
  la recuperación selectiva y su ruta técnica con LangGraph JS y React/shadcn.
- **Q17 resuelta:** el principal será gratuito y el fallback será un modelo
  de pago muy barato definido por el usuario. Se autoriza ese uso de pago y
  se abandona la espera de cuota con guardado y reanudación. No se convierte
  la expectativa de disponibilidad en una garantía técnica de servicio.

La lista concreta de modelos y las credenciales siguen siendo preparación
de ejecución, no nuevas preguntas de alcance. Se preservó una copia de la
implementación actual en `recovery-backups/`, excluyendo archivos de entorno,
y se crearon los tickets correctivos 06–10. No se ha borrado `src/`.

El usuario eligió «gpt 6 luna» como fallback y confirmó que las credenciales
estarán en `.env`, aún sin configurar. Se verificó el ID `openai/gpt-6-luna`
en su [página oficial de OpenRouter](https://openrouter.ai/openai/gpt-6-luna),
que anuncia herramientas, JSON Schema e imágenes. Esa publicación no
sustituye una prueba real. El orden inicial queda Qwen gratuito → GPT-6 Luna.
