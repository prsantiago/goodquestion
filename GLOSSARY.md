# Domain Glossary: GoodQuestion

This glossary establishes the canonical domain vocabulary for GoodQuestion. Use these exact terms in code, tests, issues, and documentation.

## Core Concepts

- **Encargo (`Submission` / `Brief`)**: El texto enviado inicialmente por el usuario para investigar. Contiene la pregunta principal y puede incluir contexto adicional, público objetivo, ámbito geográfico o temporal, y datos propios (CSV, tablas o cifras).
- **Evidencia del Cliente (`ClientEvidence`)**: Datos propios, tablas o cifras pegadas directamente por el usuario en el encargo. Se incorporan a la investigación con su procedencia identificada, sin sustituir automáticamente toda la respuesta.
- **Plan de Investigación (`ResearchPlan`)**: Desglose estructurado del encargo producido por el agente de planificación. Cuestiona la premisa cuando procede, identifica dimensiones ortogonales y formula directivas de búsqueda web.
- **Dimensión (`Dimension`)**: Aspecto o ángulo específico y ortogonal relevante para responder la pregunta (p. ej., inversión de capital, talento investigador, infraestructura de computación, regulación).
- **Evidencia (`EvidenceBase`)**: Base de conocimiento estructurada reunida durante la investigación. Contiene hallazgos, afirmaciones respaldadas, cifras, fuentes primarias y desacuerdos.
- **Cifra (`Figure`)**: Dato numérico o métrico verificado. Se categoriza explícitamente como medición empírica o proyección a futuro, y se marca si procede de una fuente única. Conserva enlace directo a su fuente.
- **Medición (`Measurement`)**: Cifra empírica observada en el pasado o presente basada en datos verificables.
- **Proyección (`Projection`)**: Estimación, previsión o modelo prospectivo sobre el futuro. Debe distinguirse claramente de una medición.
- **Desacuerdo (`Disagreement`)**: Conflicto o tensión explícita entre fuentes creíbles sobre una dimensión central. Presenta ambas posiciones sin ocultar el debate.
- **Fuente (`SourceReference`)**: Origen documental de una cifra o afirmación (URL, título, autor/organismo, fecha de consulta).
- **Narrativa (`Narrative`)**: Síntesis argumental estructurada producida por el agente de storytelling a partir de la evidencia, orientada a la audiencia del encargo.
- **Storyboard (`Storyboard`)**: Especificación interna de escenas que describe el recorrido narrativo y los ganchos visuales que se dibujarán o transformarán al hacer scroll.
- **Escena (`Scene`)**: Unidad del recorrido narrativo que combina texto explicativo con un componente visual reactivo.
- **Historia Visual (`BuiltStoryArtifact`)**: Artefacto web interactivo final producido por el agente de diseño y construcción. Despliega texto y visuales reactivos mediante scrollytelling en navegador.
- **Double Check (`DoubleCheck`)**: Proceso iterativo de revisión de la narrativa y la Historia Visual contra la evidencia disponible y su presentación al lector. Devuelve correcciones específicas a storytelling o diseño y revisa de nuevo el resultado para su entrega, sin reabrir la investigación.
- **Enlace Único (`StoryUrl`)**: Dirección web única, estable e inenumerable (entropía criptográfica) donde se publica la historia terminada. No requiere autenticación.
- **No-Indexación (`NoIndex`)**: Directiva de publicación (`X-Robots-Tag: noindex, nofollow` y meta robots) que impide que la historia aparezca en buscadores o listados públicos.
- **Destinatario Fijo (`FixedRecipient`)**: Dirección de correo electrónico configurada en el servidor (a través de variable de entorno) a la que se envían las notificaciones de historias terminadas con su enlace.
