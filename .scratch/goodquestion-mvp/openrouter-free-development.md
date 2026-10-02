# OpenRouter gratuito en desarrollo y modelos por etapa

Verificado: **2026-10-02**. Fuentes oficiales y lectura del catálogo público `GET https://openrouter.ai/api/v1/models`. No se hicieron llamadas a modelos, no se consultaron claves ni se creó una cuenta. Los candidatos están anunciados en el catálogo; su ejecución con las herramientas del MVP sigue sin probarse.

## Decisión vigente tras Q16–Q17

Todos los agentes usan `qwen/qwen3.8-27b:free` como principal durante desarrollo
y `openai/gpt-6-luna` como fallback de pago barato elegido por el usuario. Ese
uso de pago está autorizado. Las claves se configurarán en `.env` y aún no
están disponibles. No esperar cuota con checkpoints ni reanudación; continuar
con el fallback y registrar modelo efectivo y coste. Las notas Q12–Q15 al
final son historia de decisiones, supersedidas por Q17 en cuanto a pago y espera.

El ID de GPT-6 Luna está publicado con herramientas, JSON Schema e imágenes;
la tarifa anunciada es $0.10 por millón de tokens de entrada y $0.50 por millón
de salida, con cargos de caché aparte. Esto es tarifa de referencia, no una
estimación del coste total de una historia. [Página oficial consultada](https://openrouter.ai/openai/gpt-6-luna).

## Recomendación concreta

**Propuesta para desarrollo:** comenzar con `qwen/qwen3.8-27b:free` como modelo explícito común a las etapas. En el catálogo actual anuncia coste cero para entrada y salida, herramientas, salidas estructuradas y entrada de texto/imagen/video. Su página oficial confirma esas capacidades y contexto de 262.144 tokens. Permite investigar con herramientas y, si se implementa la captura correspondiente, revisar imágenes del artefacto. Esta elección facilita comparar resultados porque identifica un modelo concreto; no acredita todavía calidad editorial ni visual. [Modelo oficial](https://openrouter.ai/qwen/qwen3.8-27b:free).

**Alternativa de experimentación:** `openrouter/free`. Selecciona aleatoriamente entre modelos gratuitos compatibles con las capacidades pedidas y devuelve el modelo realmente utilizado. El router y la inferencia no tienen coste. Puede variar el comportamiento entre invocaciones y la oferta cambia; no elige automáticamente el mejor modelo para GoodQuestion. [Free Models Router](https://openrouter.ai/docs/guides/routing/routers/free-router).

El sufijo `:free` solo funciona en modelos que tienen esa variante publicada; no convierte arbitrariamente un modelo de pago en gratuito. [Free Variant](https://openrouter.ai/docs/guides/routing/model-variants/free).

## Límites reales del servicio

| Compras acumuladas de créditos | Límite nominal por minuto | Límite nominal por día |
|---|---:|---:|
| Menos de 10 créditos | 20 peticiones | 50 peticiones |
| Al menos 10 créditos | 20 peticiones | 1.000 peticiones |

Los números proceden de las constantes oficiales utilizadas por la documentación: `FREE_MODEL_RATE_LIMIT_RPM=20`, `FREE_MODEL_CREDITS_THRESHOLD=10`, `FREE_MODEL_NO_CREDITS_RPD=50`, `FREE_MODEL_HAS_CREDITS_RPD=1000`. [Constantes oficiales](https://raw.githubusercontent.com/OpenRouterTeam/docs/main/snippets/exports/constants.mdx).

La documentación actual añade una tolerancia por redondeos y comisiones: concede el nivel superior desde un crédito por debajo del umbral, actualmente nueve. El contador efectivo se consulta mediante `GET /api/v1/key` → `free_model_daily_requests` (`used`, `limit`, `remaining`), por día UTC. El nivel depende de compras históricas, no de haber consumido diez créditos ni solo de `is_free_tier`. Crear claves adicionales no multiplica la capacidad. Pueden existir restricciones adicionales del proveedor. [Límites oficiales](https://openrouter.ai/docs/api_reference/limits).

Comprar créditos eleva la cuota; no hace que las llamadas a una variante gratuita pasen a cobrar tokens. Tampoco hace gratuita la búsqueda de Tavily/Exa ni cualquier servicio adicional. Por tanto, **LLM gratuito no implica ejecución completa del MVP a coste cero**. La compra no es un requisito para probar unas pocas llamadas reales.

## Otros candidatos y criterios

La lectura del catálogo público confirmó los siguientes candidatos. Las capacidades son las anunciadas, no resultados de pruebas propias. [Catálogo público oficial](https://openrouter.ai/api/v1/models).

| ID | Entrada | Herramientas | JSON Schema anunciado | Contexto |
|---|---|---|---|---:|
| `qwen/qwen3.8-27b:free` | Texto, imagen, video | Sí | Sí | 262.144 |
| `nvidia/nemotron-3-super-120b-a12b:free` | Texto | Sí | Sí | 262.144 |
| `dots-studio/dots-3-note-preview:free` | Texto, imagen | Sí | Sí | 512.000 |
| `cohere/north-mini-code:free` | Texto | Sí | No anunciado | 256.000 |

Todas esas entradas tenían `pricing.prompt="0"` y `pricing.completion="0"`. Dots figura como preview con `expiration_date="2026-12-31"`; no conviene tratarlo como disponibilidad permanente. Nemotron es una alternativa para etapas de texto; su endpoint gratuito avisa que registra contenido y pide no enviar información confidencial o personal. [Página oficial Nemotron](https://openrouter.ai/nvidia/nemotron-3-super-120b-a12b:free).

No se propone un ranking de rendimiento: la latencia publicada, los benchmarks generales y el tamaño del modelo no demuestran su calidad para investigación, narrativa o generación de visuales del proyecto. En Qwen, la página describe JSON Schema mediante `response_format`, mientras el catálogo enumera `structured_outputs` y omite `response_format`; la prueba real debe verificar el formato elegido, sin inferir soporte universal desde un solo campo.

## Encaje en LangGraph y configuración por etapa

LangGraph permite nodos independientes y herramientas; los nodos pueden invocar modelos diferentes sin alterar el orden del flujo. [Workflows and agents](https://docs.langchain.com/oss/javascript/langgraph/workflows-agents). `ChatOpenRouter` permite configurar el modelo y ofrece herramientas, salida estructurada y metadatos de tokens; las modalidades dependen del modelo. [Integración JavaScript oficial](https://docs.langchain.com/oss/javascript/integrations/chat/openrouter).

**Configuración acordada, aún sin implementar:** modelos por `plan`, `research`, `storytelling`, `design` y `doubleCheck`, con principal común gratuito en desarrollo y sobrescrituras por etapa en producción. Registrar el modelo solicitado y el servido. El fallback de pago GPT-6 Luna queda autorizado por Q17; no agregar modelos ajenos a la lista del usuario.

El researcher debe tener herramientas; los traspasos deben validarse con esquemas; la revisión de capturas necesita un modelo con visión. Poder generar código React usando texto no implica poder revisar visualmente su renderizado. Configurar `provider.require_parameters: true` ayuda a exigir endpoints con los parámetros solicitados. [Structured Outputs](https://openrouter.ai/docs/guides/features/structured-outputs).

## Reintentos técnicos y corrección editorial

Las respuestas 429 pueden proceder de OpenRouter o del proveedor. Para la cuota agotada del principal gratuito, Q17 establece continuar con el fallback de pago; no esperar su restablecimiento ni programar una continuación. Una respuesta en streaming puede terminar con un evento de error aunque comenzara con HTTP 200. [Errores y límites oficiales](https://openrouter.ai/docs/api_reference/limits).

Conservar historias y evidencia para acceso y trazabilidad; no implementar recuperación desde checkpoints. Los reintentos técnicos de un nodo son configurables y distintos del fallback de modelo. [LangGraph fault tolerance](https://docs.langchain.com/oss/javascript/langgraph/fault-tolerance).

Esto es distinto del ciclo editorial: double check solicita correcciones específicas de storytelling/diseño y vuelve a revisar hasta obtener un artefacto aceptable según la decisión del usuario. No introducir un contador que apruebe al agotar intentos. Los parámetros de recursión y ejecución del framework tampoco deben convertirse accidentalmente en un límite editorial oculto.

Pendiente: verificar una llamada real con herramienta, una salida estructurada y una entrada de imagen; ejecutar el piloto completo y evaluar si el modelo gratuito cumple la calidad deseada. La documentación permite proponer la integración, pero no prometer que el resultado será hermoso ni que terminará siempre bajo las cuotas disponibles.

## Historial: selección y aclaración de cuotas tras Q12–Q15

El usuario acepta Qwen como modelo inicial de desarrollo y desea recurrir a
otro modelo gratuito si el primero deja de estar disponible. La cuota diaria
gratuita se comparte entre modelos a nivel de cuenta: cambiar el ID del modelo
o crear otra clave no renueva esa cuota. El contador efectivo se consulta en
`free_model_daily_requests` de `GET /api/v1/key`. Debe distinguirse de la
saturación o los límites de un proveedor/modelo, que sí pueden resolverse con
otro modelo disponible. [Límites oficiales, consultados de nuevo](https://openrouter.ai/docs/api_reference/limits).

OpenRouter admite `models` como lista ordenada de alternativas y devuelve el
modelo efectivamente utilizado. Se propone una lista exclusivamente gratuita,
compatible con las capacidades de cada etapa. Ese mecanismo no evita la cuota
global. [Model Fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks).

La espera con persistencia y reanudación automática ante agotamiento de la
cuota compartida sigue pendiente de aceptación en Q15. No se autoriza el
cambio automático a modelos de pago.

### Aclaración del usuario sobre el fallback

Por ahora todos los agentes usarán el mismo modelo gratuito principal. El
usuario proporcionará la lista de modelos gratuitos permitidos para fallback;
el implementador no seleccionará ni agregará alternativas por su cuenta.
Los candidatos y `openrouter/free` descritos anteriormente son investigación,
no modelos de respaldo aceptados. La lista sigue pendiente de entrega.
Esta aclaración no cambia el alcance de la cuota compartida ni acepta
implícitamente la espera con reanudación automática.
