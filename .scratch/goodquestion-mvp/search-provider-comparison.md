# Tavily vs. Exa para investigación real en GoodQuestion

Fecha de consulta: 2026-10-02. Investigación documental con fuentes oficiales; no se han realizado llamadas de pago ni un benchmark del MVP. Los precios son USD y pueden cambiar. Esta nota propone una selección; no sustituye una decisión del usuario ni declara aceptación del producto.

## Resultado provisional

**Exa es el candidato inicial por coste marginal para búsquedas de hasta diez resultados con contenido incluido.** Recomiendo comparar Exa `auto` con Tavily `basic` y `advanced` en un pequeño piloto idéntico, y probar Exa `instant` como alternativa económica. La calidad final, el coste por evidencia útil y la latencia de extracción determinarán la elección. La tarifa por llamada no permite concluir qué proveedor responde mejor al Encargo.

## Tarifas y unidades

| Operación | Tavily PAYGO | Exa PAYGO |
| --- | --- | --- |
| Búsqueda económica | `basic`, `fast`, `ultra-fast`: 1 crédito = $0.008 | `instant`: $0.004, hasta 10 resultados |
| Búsqueda general | `advanced`: 2 créditos = $0.016 | `fast` / `auto`: $0.007, hasta 10 resultados |
| Lectura de URLs conocidas | Extract: 1 crédito por 5 URLs exitosas en `basic`; 2 en `advanced` | Contents: $0.001 por página y tipo de contenido |
| Más resultados | Search permite hasta 20 resultados | Cada resultado por encima de 10 añade $0.001 |

Fuentes: [créditos y tarifas Tavily](https://docs.tavily.com/documentation/api-credits), [modos y límites Tavily Search](https://docs.tavily.com/documentation/api-reference/endpoint/search), [tarifas Exa](https://exa.ai/docs/admin/pricing).

Exa incluye texto y highlights en Search para los primeros diez resultados; las AI summaries cuestan $0.001 por página adicionalmente. En Contents, texto y highlights cuentan como dos tipos facturables por página. Deep cuesta $0.012 por llamada (`deep-lite` / `deep`) o $0.015 (`deep-reasoning`), hasta diez resultados. [Cambio de tarifas Exa](https://exa.ai/docs/changelog#exa-pricing-update), [tarifas actuales](https://exa.ai/docs/admin/pricing).

Para mantener OpenRouter como proveedor de razonamiento y LangGraph como orquestador propio, la comparación inicial debe usar Search + lectura, sin delegar toda la investigación al endpoint de agente del proveedor. Esta es una propuesta arquitectónica para GoodQuestion.

## Ejemplos normalizados de coste

Son cálculos indicativos de llamadas exitosas, no presupuestos de una Historia Visual. Excluyen LLM, reintentos, hosting y email; tampoco garantizan el mismo recall o calidad documental entre modalidades.

**Una consulta, hasta diez resultados, contenido de cinco fuentes:**

| Configuración | Cálculo | Coste |
| --- | --- | --- |
| Tavily basic + Extract basic de 5 URLs | (1 + 1) créditos × $0.008 | $0.016 |
| Tavily advanced + Extract advanced de 5 URLs | (2 + 2) créditos × $0.008 | $0.032 |
| Tavily basic con `include_raw_content` | 1 crédito × $0.008 | $0.008 |
| Exa instant con texto/highlights de resultados | $4 / 1,000 | $0.004 |
| Exa auto con texto/highlights de resultados | $7 / 1,000 | $0.007 |

Tavily admite contenido completo dentro de Search; no hace falta añadir Extract si esa respuesta ya permite comprobar la evidencia. Extract da control sobre URLs seleccionadas. [Tavily extracción en uno o dos pasos](https://help.tavily.com/articles/3363168593-extracting-web-content-using-tavily), [créditos Tavily](https://docs.tavily.com/documentation/api-credits). Exa documenta el contenido incluido y la tarifa Instant. [Exa Search](https://exa.ai/docs/search/quickstart), [cambio de tarifas](https://exa.ai/docs/changelog#exa-pricing-update).

**Encargo indicativo de 20 consultas y lectura de 30 URLs seleccionadas:**

| Configuración | Cálculo | Coste |
| --- | --- | --- |
| Tavily basic + Extract basic | (20 + 30 / 5) × $0.008 | $0.208 |
| Tavily advanced + Extract advanced | (40 + 2 × 30 / 5) × $0.008 | $0.416 |
| Tavily basic con raw content incluido | 20 × $0.008 | $0.160 |
| Tavily advanced con raw content incluido | 20 × $0.016 | $0.320 |
| Exa auto con contenido incluido | 20 × $0.007 | $0.140 |
| Exa instant con contenido incluido | 20 × $0.004 | $0.080 |
| Exa auto anterior + 30 lecturas nuevas, solo texto | $0.140 + 30 × $0.001 | $0.170 |

En las filas con contenido incluido, las 30 URLs elegidas deben estar entre los resultados ya devueltos y contar con texto suficiente; no se añade otra lectura. Comparando ese mismo flujo, Exa auto ($0.140) cuesta un 12.5% menos que Tavily basic ($0.160); esa diferencia por sí sola no justifica aceptar evidencia peor. La última fila representa una lectura adicional independiente. Las filas Tavily que usan Extract separan búsqueda y extracción de lotes completos de cinco URLs. Cálculos propios sobre [tarifas Tavily](https://docs.tavily.com/documentation/api-credits), [Exa Instant](https://exa.ai/docs/search/quickstart) y [Search con contenido incluido](https://exa.ai/docs/changelog#exa-pricing-update).

## Capacidad de lectura y límites de evidencia

Tavily Search distingue `content` de `raw_content`; este último devuelve HTML limpio y procesado como Markdown o texto. `auto_parameters` puede elevar la búsqueda a `advanced`; fijar `search_depth` evita un cambio de coste implícito. [Referencia Search](https://docs.tavily.com/documentation/api-reference/endpoint/search).

Tavily Extract devuelve Markdown o texto y expone URLs fallidas; no cobra extracciones fallidas. `advanced` está orientado a tablas y contenido embebido, con posible aumento de latencia. Los timeouts predeterminados son 10 segundos en basic y 30 en advanced; son límites de espera, no mediciones de velocidad. [Referencia Extract](https://docs.tavily.com/documentation/api-reference/endpoint/extract), [créditos](https://docs.tavily.com/documentation/api-credits).

Exa documenta lectura de páginas con JavaScript, PDFs y layouts complejos; también expone el estado por URL. La documentación consultada no establece fidelidad garantizada para PDFs escaneados, OCR o tablas numéricas. [Exa Contents](https://exa.ai/docs/contents/quickstart).

Exa permite `maxAgeHours: 0` para lectura fresca, `-1` para caché y valores positivos para limitar su antigüedad; `livecrawlTimeout` controla la espera. `costDollars` es una estimación de respuesta, mientras que la facturación usa contadores de uso. [Referencia Contents](https://exa.ai/docs/reference/get-contents).

No encontré en las páginas oficiales Tavily consultadas una garantía explícita de extracción de PDFs ni de OCR. Eso es una incertidumbre documental, no prueba de ausencia de soporte. El piloto debe incluir PDFs de texto, tablas y páginas dinámicas; una cifra crítica necesita conservar URL, fecha de consulta y fragmento verificable, cualquiera que sea el proveedor.

## Rendimiento: qué sabemos y qué falta

Exa publica latencias típicas de ~250 ms (`instant`), ~450 ms (`fast`), ~1 s (`auto`), ~4 s (`deep-lite`), 4–15 s (`deep`) y 12–40 s (`deep-reasoning`). Cubren búsqueda con contenido cacheado; lectura fresca y síntesis pueden añadir tiempo. Son cifras del proveedor. [Guía Search Exa](https://exa.ai/docs/search/quickstart).

Tavily describe advanced como mayor relevancia y latencia, basic como equilibrio, y fast/ultra-fast como modos de velocidad. No hay una medición independiente comparable en esta investigación. [Referencia Search Tavily](https://docs.tavily.com/documentation/api-reference/endpoint/search).

Exa publica un benchmark propio de Instant frente a Tavily Ultra Fast, Brave y Parallel: consultas SealQA con palabras aleatorias añadidas, ejecución desde `us-west-1`. Sirve como contexto de su afirmación, no como demostración de superioridad para investigaciones en español, selección de fuentes primarias o extracción completa de páginas. [Metodología Exa Instant](https://exa.ai/blog/exa-instant).

## Free tiers y divergencias documentales

Tavily ofrece 1,000 créditos al mes sin tarjeta; se reinician el día uno. No debe presupuestarse acumulación indefinida. [Free tier](https://www.tavily.com/pricing), [reinicio de créditos](https://help.tavily.com/articles/3116968635-when-do-my-monthly-api-credits-reset).

Exa documenta $10 de saldo gratuito inicial y reinicio a $10 el primer día de cada mes; el primer equipo recibe otros $10 al completar onboarding. No exige tarjeta. La página comercial resume $20 iniciales más $10 mensuales, pero el bono depende del onboarding según documentación. No verifiqué vencimiento del bono único o del saldo comprado. [Exa pricing docs](https://exa.ai/docs/admin/pricing), [página comercial](https://exa.ai/pricing).

La página comercial Exa muestra Search genérico a $7/1,000, mientras que las docs actuales distinguen Instant a $4. La guía Contents dice que todos los contenidos vienen incluidos, pero la tabla de precios y changelog cobran summaries aparte. Para estimar uso, esta nota prioriza las tarifas detalladas y excluye summaries automáticas. Confirmar coste registrado en el piloto antes de una decisión definitiva. [Exa página comercial](https://exa.ai/pricing), [tarifas detalladas](https://exa.ai/docs/admin/pricing), [Contents](https://exa.ai/docs/contents/quickstart).

## Piloto propuesto

1. Misma lista de consultas derivada del Plan de Investigación, mismas restricciones de dominio/fecha/idioma, mismo número de resultados y modelo OpenRouter.
2. Evaluar cobertura de dimensiones, fuentes primarias, duplicados y afirmaciones/cifras verificables; registrar lectura fallida, truncada o sin contexto suficiente.
3. Medir duración completa, p50/p95 de búsqueda y lectura, coste real de API y tokens LLM, y coste por evidencia aceptada. Publicar las configuraciones y resultados por proveedor.
4. Si Exa auto aporta evidencia comparable con menor coste, adoptarlo; si Instant mantiene esa calidad, reducir coste con Instant. Si Tavily recupera fuentes decisivas que Exa pierde o reduce reintentos y tokens, recalcular el coste completo y elegir Tavily.

Esta propuesta queda pendiente de un Encargo piloto y configuración local de claves; no se han solicitado ni leído valores secretos. No se han ejecutado llamadas contra estas APIs.
