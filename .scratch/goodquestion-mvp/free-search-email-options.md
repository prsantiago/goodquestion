# Opciones gratuitas de búsqueda y email para el piloto real

Consulta: 2026-10-02. Fuentes oficiales actuales; no se crearon cuentas ni se ejecutaron llamadas a estas APIs. Los límites son del proveedor, no un presupuesto editorial impuesto a GoodQuestion. La gratuidad de búsqueda/email tampoco cubre los tokens de OpenRouter.

## Selección mínima propuesta

**Exa Auto con la cuota gratuita recurrente y Resend Free** es una combinación razonable para este piloto. Exa ya cumple la condición de tener cuota gratis mensual; no hace falta pasar a otro proveedor para obtenerla. Resend permite un email real al Destinatario Fijo sin gestionar DNS si este coincide con el email de la cuenta Resend. Si el destinatario es otro, requiere dominio propio verificado. Esta elección prioriza pocas integraciones y prueba real; no declara superioridad de calidad sin medirla. [Exa](https://exa.ai/docs/admin/pricing), [Resend para pruebas](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).

Tavily es alternativa válida sin tarjeta y con cuota recurrente. Firecrawl también tiene ahora un plan mensual gratis real, pero separa coste de búsqueda y lectura y tiene menor velocidad permitida de llamadas. Brave exige tarjeta aun usando solo créditos gratis. [Tavily](https://docs.tavily.com/documentation/api-credits), [Firecrawl](https://www.firecrawl.dev/pricing), [Brave](https://api-dashboard.search.brave.com/documentation/resources/help-feedback).

## Búsqueda: gratis recurrente frente a prueba única

| Proveedor | Cuota recurrente / requisitos | Capacidad indicativa de búsqueda sin otras operaciones |
| --- | --- | --- |
| Tavily | 1,000 créditos/mes; sin tarjeta | 1,000 basic/fast/ultra-fast o 500 advanced |
| Exa | $10/mes; sin tarjeta; primer equipo | 1,428 Auto/Fast ($0.007), o 2,500 Instant ($0.004), hasta 10 resultados |
| Brave Search | $5/mes por plan; exige tarjeta; no hay plan gratuito independiente | 1,000 Search/mes a $0.005 |
| Firecrawl | 1,000 créditos/mes; sin tarjeta | 500 búsquedas de hasta 10 resultados; lectura adicional comparte cuota |

Los recuentos son cálculos propios con tarifas oficiales, no historias completas ni calidad equivalente. Fuentes: [Tavily créditos](https://docs.tavily.com/documentation/api-credits), [Tavily Search](https://docs.tavily.com/documentation/api-reference/endpoint/search), [Exa tarifas](https://exa.ai/docs/admin/pricing), [Exa saldo gratis](https://exa.ai/docs/admin/billing), [Brave tarifas](https://brave.com/search/api/), [Brave requisitos](https://api-dashboard.search.brave.com/documentation/resources/help-feedback), [Firecrawl tarifas](https://www.firecrawl.dev/pricing).

Tavily reinicia créditos el primer día del mes. Su free tier agotado detiene solicitudes hasta reinicio o cambio de plan. [Tavily pricing](https://www.tavily.com/pricing), [fecha de reinicio](https://help.tavily.com/articles/3116968635-when-do-my-monthly-api-credits-reset).

Exa entrega los $10 iniciales completos al registrarse y reinicia el saldo gratis a $10 el día uno, sin acumular sobrantes. El primer equipo obtiene además $10 una sola vez al completar onboarding; ese bono no caduca. Al agotar saldo devuelve HTTP 402. [Exa billing](https://exa.ai/docs/admin/billing).

Brave permite prepay de $0 para usar solo los $5 mensuales, pero comprueba tarjeta con una retención de $0/$1 reembolsada. Con saldo prepago agotado se pausa; auto-reload compra saldo si se activa. Su anuncio de free credits pide atribución en la web/about del proyecto. [Brave FAQ](https://api-dashboard.search.brave.com/documentation/resources/help-feedback), [anuncio oficial](https://brave.com/blog/most-powerful-search-api-for-ai/).

**Firecrawl cambió su oferta:** la página vigente indica cuota mensual recurrente de 1,000 créditos, efectiva desde 2026-09-04; no debe usarse aquí el dato histórico de una prueba única de 500 créditos. Sin rollover; el plan gratis no admite PAYGO y devuelve 402 al agotarse. [Tarifas vigentes](https://www.firecrawl.dev/pricing), [billing](https://docs.firecrawl.dev/billing).

## Lectura efectiva y límites prácticos

| Proveedor | Texto para fundamentar la Evidencia | Límite de ritmo publicado |
| --- | --- | --- |
| Tavily | Search puede incluir `raw_content` sin Extract separado; Extract selecciona URLs conocidas: 1/2 créditos por 5 extracciones exitosas basic/advanced | Development 100 RPM; Production 1,000 RPM; no asignar automáticamente Production al free tier |
| Exa | Texto/highlights incluidos en Search hasta 10 resultados; Contents independiente $0.001 por página/tipo; summaries extra | Free Search 10 QPS; Contents 100 QPS por defecto, sujeto al plan |
| Brave | LLM Context devuelve contenido preextraído relevante; no equivale a garantizar texto íntegro de una URL elegida | Search plan 50 QPS |
| Firecrawl | Search 2 créditos por cada bloque de 10 resultados; Markdown scraping +1 por página web; PDF parsing +1 por página PDF | Free Search/Scrape 10 RPM; 2 navegadores concurrentes |

Fuentes: [Tavily Search](https://docs.tavily.com/documentation/api-reference/endpoint/search), [Extract](https://docs.tavily.com/documentation/api-reference/endpoint/extract), [rate limits](https://docs.tavily.com/documentation/rate-limits); [Exa contenido incluido](https://exa.ai/docs/changelog#exa-pricing-update), [Contents](https://exa.ai/docs/contents/quickstart), [tarifas](https://exa.ai/docs/admin/pricing), [límites](https://exa.ai/docs/admin/billing); [Brave LLM Context](https://api-dashboard.search.brave.com/documentation/services/llm-context), [capacidad](https://brave.com/search/api/); [Firecrawl Search](https://docs.firecrawl.dev/features/search#cost-implications), [límites](https://docs.firecrawl.dev/rate-limits).

Para una ejecución indicativa de **20 búsquedas de hasta diez resultados y 30 páginas HTML leídas**:

- Exa Auto con lectura incluida: $0.140 de saldo; unas 71 ejecuciones en $10, antes de reintentos y lecturas nuevas. Contents independiente de otras 30 URLs añade $0.030 si se pide solo texto.
- Tavily basic con raw content incluido: 20 créditos; hasta 50 ejecuciones con 1,000 créditos si las páginas necesarias ya llegan legibles. Basic + Extract separado de 30 URLs: 26 créditos; hasta 38 ejecuciones.
- Firecrawl Search separado + lectura selectiva: 20 × 2 + 30 = 70 créditos; hasta 14 ejecuciones. Scraping de los diez resultados de cada búsqueda consumiría 240 créditos; PDFs largos consumen más por página.
- Brave: 20 Search calls consumen $0.10; hasta 50 ejecuciones solo para búsqueda. Lectura independiente completa necesita resolver otro mecanismo y su coste.

Cálculos propios sobre las tarifas citadas arriba, sin garantía de equivalencia documental. Estos números explican consumo de plataforma; **no limitan la profundidad editorial por encargo**.

La ayuda oficial Brave consultada prohíbe conservar datos de su API salvo acuerdo con su equipo. Dado que GoodQuestion conserva Evidencia auditable, habría que aclarar los derechos de almacenamiento aplicables al plan antes de seleccionarlo. No se afirma que exista esa restricción sobre páginas obtenidas independientemente. [Brave FAQ: data retention](https://api-dashboard.search.brave.com/documentation/resources/help-feedback).

Las cuotas requieren manejar 429 con espera/backoff y el agotamiento como estado explícito. No deben disparar fixtures ni fingir finalización de investigación. Esta es una propuesta de comportamiento del MVP.

## Email transaccional: Resend y Brevo

| Servicio | Gratis recurrente | Remitente y prueba local real |
| --- | --- | --- |
| Resend | 3,000 emails/mes, máximo 100/día; 3 dominios; sin tarjeta | `onboarding@resend.dev` solo envía al email asociado a la cuenta; para otro destinatario, dominio propio verificado |
| Brevo | 300 emails/día, sin límite de tiempo ni tarjeta; sin acumulación diaria | Remitente verificado por código o dominio autenticado; comprobar activación de plataforma transaccional |

Fuentes: [Resend pricing](https://resend.com/pricing), [Resend sin tarjeta](https://resend.com/products/transactional-emails), [restricción resend.dev](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain), [Brevo plan gratis](https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans), [límites Brevo](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan), [remitentes Brevo](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email), [activación SMTP](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP).

Resend envía desde dominio propio verificado para destinatarios generales; el modo `resend.dev` puede completar un piloto real dirigido a la cuenta sin comprar dominio. Es una limitación de destinatarios, no un email simulado. [Resend domain setup](https://resend.com/docs/dashboard/domains/introduction), [testing](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).

Brevo acepta verificación individual mediante código de seis dígitos si el dominio no está autenticado; autenticar dominio verifica automáticamente remitentes. Su documentación de cumplimiento indica que puede sustituir temporalmente From por un dominio suyo si se usa un dominio gratuito o sin autenticar. No conviene prometer que un Gmail verificado equivale a remitente propio autenticado. [Crear remitente](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email), [reescritura de remitente](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders).

Brevo expone REST API y SMTP; sus docs advierten que una plataforma transaccional aún sin activar puede requerir ticket al soporte. Cuando se agotan los 300 envíos diarios, hasta 1,000 transaccionales adicionales quedan en cola; superar la cola pierde envíos. [API/SMTP](https://www.brevo.com/products/transactional-email/), [activación](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP), [cola y límite](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan).

**Recomendación:** Resend para el piloto si el email fijo es el de la cuenta, o si ya hay dominio/DNS disponibles. Brevo sigue siendo válido si el usuario lo prefiere o necesita su mayor cuota diaria, pero no resuelve automáticamente el alta/activación del remitente. Ambos necesitan comprobar envío y recepción real. Ninguna cifra comercial de entregabilidad sustituye esa prueba.

## Datos que quedan por resolver

- Encargo piloto, selección de búsqueda, alta de cuenta y clave configurada localmente.
- Servicio de email, dirección del Destinatario Fijo, y coincidencia con cuenta Resend o disponibilidad de dominio/DNS.
- Textos completos, fechas, fragmentos y cifras recuperados por la configuración elegida; coste/duración registrados. No se midió calidad o latencia comparativa.
- Para una prueba fuera del mismo ordenador, el Enlace Único debe apuntar a un host accesible: recibir un email que contiene `localhost` acredita el envío, pero ese enlace solo abre donde corre la aplicación. Es una condición técnica del piloto local, no exige publicar ahora.
