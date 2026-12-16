# ADR 0001: Arquitectura MVP Basada en Servicios y Bloques Visuales Declarativos

Estado: Accepted. Fecha: 2026-11-13.

GoodQuestion convierte un Encargo en una Historia Visual verificada priorizando el uso directo de APIs y librerías estándar ("thin glue") frente a infraestructura artesanal desde cero:

1. **Orquestación y Salida Estructurada (`async/await` + Vercel AI SDK + Zod)**:
   - El pipeline se ejecuta como funciones asíncronas secuenciales en TypeScript (`Planificación → Investigación → Storytelling → Revisión de Historia`) sin frameworks de grafos pesados (`@langchain/langgraph`) ni checkpointers.
   - Las llamadas a modelos en OpenRouter usan Vercel AI SDK (`generateObject` con `@openrouter/ai-sdk-provider` y esquemas `zod`), delegando la validación de JSON, reintentos y fallback entre modelos autorizados al SDK en lugar de parsers regex manuales.

2. **Investigación Web y Verificación de Fuentes (`Exa Search` con `highlights: true`)**:
   - Cada directiva del Plan de Investigación realiza una única llamada a Exa Search (`POST https://api.exa.ai/search`) con `contents: { highlights: true }`, obteniendo fragmentos relevantes directamente de la API sin descargas duplicadas (`fetchPage`), sin troceado manual de pasajes (`p0, p1`) y sin lotes Map-Reduce.
   - La Síntesis y la Verificación de Fuentes (`SourceVerification`) se ejecutan en un paso sobre los highlights recuperados y la Evidencia del Cliente, validando determinísticamente que cada afirmación y Cifra enlace a una Fuente consultada real o al Encargo y que todas las Dimensiones queden evaluadas.

3. **Historia Visual Declarativa en React (Artículo Interactivo por Escenas)** _(Superseded by [ADR-0002](0002-declarative-svg-scrollytelling.md))_:
   - El etapa de Storytelling produce la Narrativa y el Storyboard como una lista tipada de Escenas (`Scene`), donde cada Escena combina párrafos respaldados por `claimIds` con un bloque visual declarativo elegido entre cuatro plantillas React preconstruidas: `metric_grid`, `bar_comparison`, `timeline_evolution` y `disagreement_split`.
   - En el MVP las Escenas se presentan como un artículo interactivo vertical (permitiendo evolucionar a layout sticky scrollytelling cambiando únicamente el contenedor React de la Escena, sin alterar el backend ni los esquemas).
   - No se genera ni compila código HTML/CSS/TSX arbitrario por historia.

4. **Revisión de Historia (`StoryReview`) y Publicación por Enlace Único**:
   - `StoryReview` combina validación determinista de datos visuales (series no vacías, unidades y enlaces a Fuentes válidos) con una revisión editorial del LLM contra la Evidencia, permitiendo una pasada de corrección en Storytelling sin reabrir la investigación web ni requerir navegadores headless (Playwright) o modelos de visión.
   - La entrega del MVP se realiza exclusivamente publicando la Historia Visual en su Enlace Único (`StoryUrl`) con directivas de No-Indexación (`NoIndex`), prescindiendo de servidores o envíos de correo electrónico.
