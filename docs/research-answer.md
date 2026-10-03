# Ticket 06: investigación con servicios reales

`npm run build` compila TypeScript y el cliente React. `npm start` carga `.env`
y sirve la entrada y las respuestas investigadas. `npm run typecheck` comprueba
tipos. `npm test` ejecuta pruebas sin servicios externos.

## Configuración

Se requieren `OPENROUTER_API_KEY` y `EXA_API_KEY`. No se imprimen ni se guardan
en los artefactos. Claves ausentes detienen el arranque; un error externo es
observable y nunca activa fixtures. La configuración inicial es
`inclusionai/ling-3.1-flash` → `stealth/space-bunny-alpha`; solo se admiten esos modelos.

Ling usa `reasoning.enabled: false`; Space Bunny exige razonamiento y usa su
menor esfuerzo admitido, `low`. Se reserva así el límite de 12.000 tokens para
producir JSON útil; el razonamiento también consume ese presupuesto según
[OpenRouter](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens).
Se mantienen validación de esquema, citas literales y contraste semántico.

Una salida JSON cuya evidencia no supera la validación estructural de citas
cuenta como intento `INVALID_OUTPUT` y activa el fallback. Los borradores
rechazados se conservan con sus motivos. El resultado válido todavía necesita
el contraste semántico del grafo; el fallback no implica aprobación.

Si ningún modelo entrega citas válidas pero existe un borrador rechazado,
sus motivos vuelven al ciclo de corrección del grafo. Si ninguno entrega un
borrador utilizable, el error del servicio permanece terminal. El límite técnico
del grafo falla visiblemente y nunca aprueba evidencia inválida. Las cifras
se comparan distinguiendo una continuación decimal de un punto final de frase.

La decisión semántica usa `answerSupported` y una comprobación `supported` por
cada afirmación. Todas deben ser positivas y completas. Los comentarios
explicativos del verificador se conservan como limitaciones visibles junto a
las lagunas de cobertura y contraste: una fuente única reconocida no equivale
por sí sola a una afirmación sin respaldo. Un resultado negativo en cualquiera
de los indicadores de respaldo devuelve la respuesta a corrección.
`GOODQUESTION_MODEL` y `GOODQUESTION_FALLBACK_MODELS` cambian su orden/lista.
En desarrollo planificación, investigación y verificación usan la misma lista.
En `NODE_ENV=production`, `GOODQUESTION_PLANNING_MODEL` y
`GOODQUESTION_RESEARCH_MODEL` permiten elegir el principal por etapa entre
las opciones autorizadas. No se agregan modelos por detección automática.

`PORT` usa 3000 por defecto. `GOODQUESTION_EVIDENCE_DIR` usa `data/research`.
Los datos están excluidos de Git y cada archivo se crea con permisos 0600.
Correo, storyboard, visuales y revisión editorial pertenecen a los tickets
posteriores. Los módulos históricos se conservan para compatibilidad de sus
pruebas; el arranque de producción usa `createResearchApp` y el nuevo grafo.

## Flujo y evidencia

La API recibe el texto íntegro del Encargo, sin pasar por el parser heurístico.
LangGraph coordina planificación → búsqueda/lectura → síntesis y nuevas
consultas cuando faltan evidencias → verificación semántica del respaldo.
La planificación propone dimensiones, hipótesis alternativas y consultas.
Exa Auto busca y `/contents` proporciona los documentos, no solo enlaces.
Los resultados vacíos y los documentos ilegibles no acreditan cobertura.
Un fallo de búsqueda es técnico; fallos individuales de lectura se registran
como lagunas. Si ningún documento es legible, se rechaza la ejecución.

Se conserva el texto documental completo. Para la síntesis se muestran como
máximo los primeros 12000 caracteres por documento, con truncamiento explícito.
Solo ese material puede citarse. El límite controla el contexto del modelo,
no recorta el Encargo ni transforma una búsqueda en evidencia suficiente.
El investigador puede pedir nuevas consultas. El límite técnico de 50 pasos
del grafo produce un fallo observable si no termina; no aprueba al agotarse.

Cada afirmación conserva dimensión, categoría, citas literales y cifras.
Se valida que las citas existan, que las cifras aparezcan en sus citas y que
los párrafos solo referencien afirmaciones conocidas. La verificación semántica
revisa el alcance, unidades, fechas y conclusiones; rechaza una respuesta sin
soporte. Es una comprobación de investigación, no el Double Check editorial.
Como toda evaluación por modelo, no garantiza la corrección de las fuentes.
Los enlaces y las citas permiten revisar su respaldo directamente.

La cobertura exige afirmaciones con evidencia externa y una evaluación explícita
de todas las preguntas de cada dimensión. Se identifica por ID y distingue
cobertura completa, parcial y ausente. La verificación evalúa el contraste de
las conclusiones decisivas y conserva sus lagunas. Los datos del
cliente usan `client:submission`, permanecen diferenciados y no cuentan como
verificación externa. Las afirmaciones de datos del cliente pueden citar fuentes
externas que respalden el método; siguen marcadas como datos del cliente y fuente
única, sin acreditar corroboración. Varios documentos del mismo dominio se
tratan conservadoramente como fuente única. Para dominios diferentes, la
verificación evalúa si reproducen el mismo origen estadístico o institución;
solo evidencia de orígenes independientes acredita contraste independiente.
Una relación incierta se muestra como independencia no confirmada.

Las citas inexistentes, errores de procedencia, cifras sin respaldo o rechazos
semánticos producen directivas de corrección y devuelven el borrador a síntesis,
manteniendo los documentos consultados. Se conservan todos los intentos y sus
errores en `research.groundingAttempts`. Una cita inválida no permite declarar
la ejecución completada ni navegar a una respuesta aprobada. La corrección es
automática; el límite técnico del grafo falla visiblemente si no converge.

La página presenta párrafos de respuesta con enlaces a afirmaciones, citas
documentales, cifras, mediciones/proyecciones, desacuerdos y lagunas. React
escapa el texto; los enlaces documentales solo admiten HTTP(S). La base de
componentes sigue la composición de shadcn/ui (Radix Slot, CVA y componentes
editables locales), con estilos compartidos y diseño adaptable al ancho.

## API y trazabilidad

- `POST /api/submissions`, JSON `{ "text": "..." }`: 202 con `jobId` aleatorio.
- `GET /api/submissions/:jobId`: estado, resultado o fallo, evidencia y métricas.
- `GET /r/:jobId`: respuesta legible o fallo observable.

Los identificadores tienen 192 bits aleatorios, no existe listado y las páginas
tienen `noindex, nofollow`. El cliente consulta progreso y navega a la respuesta.
Cerrar el navegador no cancela la petición del servidor.

Al terminar (éxito o fallo), se conserva un JSON con Encargo, plan y documentos
disponibles, borrador, verificación y métricas. No se serializa estado de
LangGraph, no hay checkpointer ni reanudación. Los resultados terminados pueden
abrirse desde sus archivos después de reiniciar; las ejecuciones activas no
se recuperan. La API solo declara finalización tras guardar el artefacto.

Cada intento de modelo registra modelo pedido/efectivo, etapa, duración,
tokens y coste devueltos por OpenRouter; los fallos conservan códigos seguros.
Se registra cada búsqueda/lectura Exa, su entrada, duración y coste reportado.
Los costes/tokens desconocidos son `null`, no cero. `knownCostUsd` suma solo
costes conocidos y `costComplete` indica si la suma cubre todos los intentos.

## Referencias de integración

- [LangChain OpenRouter](https://reference.langchain.com/javascript/langchain-openrouter).
- [LangGraph StateGraph](https://langchain-ai.github.io/langgraphjs/reference/classes/langgraph.StateGraph.html).
- [Exa JavaScript y lectura documental](https://github.com/exa-labs/exa-js).
- [Ticket 06](../.scratch/goodquestion-mvp/issues/06-servicios-reales-fallback.md).
