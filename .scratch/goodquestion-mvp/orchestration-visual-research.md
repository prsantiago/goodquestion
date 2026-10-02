# Recuperación: OpenRouter, LangGraph y calidad visual

Consulta: 2026-10-02. Investigación documental con fuentes oficiales. No se han instalado bibliotecas, realizado llamadas de pago ni modificado la aplicación. Hanademi se consultó mediante texto extraído de sus páginas; **no se ha inspeccionado su diseño renderizado ni sus animaciones en navegador**. Las propuestas siguientes no son decisiones aceptadas.

## Encaje con el repositorio

El usuario eligió OpenRouter y expresó que esperaba LangGraph para planificación → investigación → storytelling → diseño → double check. Mantener TypeScript y el servidor Node permite introducir estas dependencias sin cambiar de lenguaje. El `package.json` actual solo contiene TypeScript, Vitest y tipos de Node; no hay React ni orquestador instalado.

**Conflicto explícito:** `docs/adr/0001-stack-and-architecture.md`, marcado Accepted, decide clases propias en lugar de frameworks y HTML/CSS/JS sin framework de cliente. Adoptar LangGraph y un cliente React con shadcn requiere superseder esas partes del ADR. Su estado Accepted no demuestra que esas elecciones fueran confirmadas por el usuario.

## OpenRouter y LangGraph JS: capacidades verificadas

OpenRouter recomienda una integración específica para LangChain JavaScript: `@langchain/openrouter`, con `ChatOpenRouter`. Por tanto, no es necesario empezar con un adaptador de compatibilidad de otro proveedor. [Integración oficial de OpenRouter](https://openrouter.ai/docs/guides/community/langchain).

La integración documenta `OPENROUTER_API_KEY`, `bindTools()`, `withStructuredOutput()`, entradas multimodales y metadatos de tokens. La extracción estructurada elige JSON Schema, function calling o JSON mode según capacidades; con enrutamiento entre modelos usa function calling. Que la biblioteca exponga una función no significa que todos los modelos soporten cada modalidad. [Integración JavaScript y ejemplos](https://docs.langchain.com/oss/javascript/integrations/chat/openrouter).

Para exigir JSON Schema nativo, OpenRouter indica comprobar capacidades del modelo y configurar `provider.require_parameters: true`. Un esquema válido comprueba estructura; no verifica veracidad de las afirmaciones. [Structured Outputs](https://openrouter.ai/docs/guides/features/structured-outputs).

LangGraph JS permite nodos, conexiones condicionales, paralelismo y bucles con herramientas. `ToolNode` ejecuta las herramientas elegidas por el modelo; las herramientas de búsqueda y lectura siguen siendo responsabilidad de la aplicación. No convierte por sí solo cinco prompts en investigación efectiva. [Workflows and agents](https://docs.langchain.com/oss/javascript/langgraph/workflows-agents).

Los checkpointers guardan estado por pasos y lo asocian a un `thread_id`; permiten inspeccionar historial y continuar trabajo guardado. Hay paquetes independientes para SQLite y Postgres. [Checkpointers](https://docs.langchain.com/oss/javascript/langgraph/checkpointers). `MemorySaver` solo guarda en RAM y pierde el estado al reiniciar. [Persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence).

Los reintentos son optativos y se configuran en los nodos. Hay políticas de backoff y manejo de errores, pero deben distinguirse errores transitorios de contenido inadecuado. [Fault tolerance](https://docs.langchain.com/oss/javascript/langgraph/fault-tolerance).

**Inferencia de integración:** un checkpointer no sustituye el proceso que ejecuta trabajos ni garantiza que un servidor caído se reinicie o que un email se envíe exactamente una vez. Deben conservarse el encargo y la evidencia, recuperar los trabajos pendientes y tratar explícitamente los efectos externos. No hay motivo para introducir una pausa de aprobación humana en el producto.

## Ruta técnica mínima propuesta

1. Conservar servidor, tipos y almacenamiento que superen revisión; incorporar `@langchain/langgraph`, `@langchain/core`, `@langchain/openrouter` y esquemas validados. Verificar versiones y compatibilidad antes de instalar; este documento no acredita que una combinación concreta compile.
2. Crear un grafo explícito con artefactos compartidos: encargo, plan, documentos consultados, `EvidenceBase`, `Narrative`, `Storyboard`, historia construida y `DoubleCheckReport`.
3. Dentro de investigación, permitir al agente iterar entre búsqueda, lectura y extracción según el plan. Registrar contenido realmente consultado y procedencia antes de generar conclusiones. Un listado de URLs y títulos no basta.
4. Usar salidas estructuradas para traspasos entre etapas, con validación local y errores visibles. Guardar los artefactos costosos para evitar repetir investigación ya terminada tras un fallo posterior.
5. Dirigir las correcciones del double check a storytelling o diseño. Mantener la restricción de la spec: esa etapa no vuelve a abrir investigación. La condición de salida ante revisiones que no alcanzan calidad sigue pendiente; no inventar un máximo editorial de iteraciones.
6. Registrar duración, tokens, modelo, herramientas y coste por ejecución. Estas mediciones no introducen un límite de presupuesto por etapa.

Esta ruta conserva las responsabilidades útiles y reemplaza la coordinación sin obligar a reescribir todos los módulos. Su menor coste total es una hipótesis que depende de la auditoría del código existente.

## Qué aporta shadcn y qué falta diseñar

shadcn distribuye código de componentes accesibles y personalizables. Sus estilos iniciales son una base, pero la composición editorial sigue siendo trabajo de diseño. [Introducción oficial](https://ui.shadcn.com/docs). Su instalación para Vite utiliza React y Tailwind, lo que puede añadirse como frontend sin sustituir el servidor Node. [Instalación oficial Vite](https://ui.shadcn.com/docs/installation/vite).

Sus componentes de gráficos se construyen con Recharts y se pueden personalizar y componer. No constituyen por sí mismos un motor narrativo coordinado con el scroll. [Charts oficiales](https://ui.shadcn.com/docs/components/chart).

**Propuesta:** usar shadcn para entrada, controles, notas y fuentes; diseñar los visuales centrales como escenas editoriales propias. Un gráfico debe explicar una relación o transformación pertinente a la pregunta. La tipografía, escala, espacio, color, jerarquía, transiciones y disposición móvil necesitan criterios y comprobación visual; cambiar todos los contenedores por tarjetas no cumple ese objetivo.

Hanademi describe una pregunta convertida en explainer o chart deck. Su página de funcionamiento promete gráficos que se dibujan al hacer scroll, fuentes enlazadas, desacuerdos visibles y distinción de proyecciones y cifras débiles. Esto documenta la intención narrativa de la referencia; no verifica su implementación ni la calidad visual que percibe el usuario. [Hanademi](https://hanademi.com/), [How it works](https://hanademi.com/how-it-works).

## Decisión visual que sí requiere aclaración

| Alternativa | Libertad del agente | Implicación práctica |
|---|---|---|
| Composición de escenas con datos | Decide recorrido, número y combinación de escenas, visuales y transformaciones dentro de primitivas expresivas | Menor trabajo por historia y comprobaciones de datos más sencillas; el repertorio inicial puede limitar diseños |
| Código React generado por historia | Puede crear componentes, SVG y animaciones específicos | Mayor libertad; exige compilación, entorno de ejecución controlado y reparación de errores por artefacto |
| Composición con extensiones generadas | Reutiliza primitivas y escribe visuales propios cuando aportan valor | Coste intermedio; añade dos caminos que mantener |

Ninguna alternativa obliga a una estructura fija de cinco escenas. La primera puede producir historias variadas si el vocabulario visual es rico; la segunda también puede generar páginas repetitivas si prompts y criterios son pobres. **Inferencia:** empezar con composición expresiva reduce el coste de validación, pero no debe seleccionarse si el usuario considera esencial que diseño pueda escribir código nuevo por historia.

Preguntas pendientes para la entrevista:

- ¿Qué libertad necesita el agente de diseño: composición, código por historia o ambos? La respuesta define qué se puede rescatar del builder.
- ¿Debe permitirse un modelo distinto por etapa en OpenRouter? El proveedor está confirmado; los modelos y su evaluación no.
- ¿Qué historia concreta de Hanademi servirá de referencia de calidad y qué pregunta real se usará como piloto?
- ¿Qué resultado mostrar ante investigación insuficiente o calidad persistentemente inaceptable? La spec aplaza esta política; el double check no debe aprobar automáticamente al agotarse un contador.

La aceptación del piloto debe observar una búsqueda y lectura reales, transferencia de evidencia, diseño adaptado a la pregunta y revisión del artefacto renderizado en escritorio y móvil. Los fixtures siguen siendo útiles para regresión, pero no acreditan esa aceptación.
