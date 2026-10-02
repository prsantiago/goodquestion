# Plan de recuperación del MVP

Fecha: 2026-10-02. Plan confirmado por el usuario en Q16, con la corrección de
Q17 incorporada: principal gratuito y fallback de pago barato, sin guardar
avances para esperar cuota y reanudar. La entrevista `grill-with-docs` queda
cerrada en alcance; este documento no acredita implementación ni aceptación
del piloto. Las decisiones están en [recovery-design.md](recovery-design.md).

## Resultado esperado

Un encargo dispara planificación, investigación web real, narrativa,
storyboard, construcción de una Historia Visual específica, revisión de sus
estados renderizados y correcciones automáticas. Se entrega un enlace único
y una notificación real al destinatario fijo. La referencia visual y de
método es Hanademi; la pregunta piloto compara UE, Estados Unidos y China en
IA sin imponer una conclusión.

## Decisiones ya confirmadas

- OpenRouter; mismo modelo gratuito principal en todos los agentes durante
  desarrollo, inicialmente `qwen/qwen3.8-27b:free`.
- Lista de fallback proporcionada exclusivamente por el usuario, incluyendo
  `openai/gpt-6-luna` como modelo de pago barato para continuar al fallar el
  gratuito. No corresponde al implementador agregar alternativas por su cuenta.
  Modelos configurables por etapa para producción.
- Exa Auto para investigación y Resend para correo.
- Base de componentes compartida con libertad para crear composiciones y
  visuales específicos por historia; compilación y revisión en navegador.
- Double Check dirige correcciones a storytelling/diseño, sin reabrir la
  investigación ni introducir un máximo editorial de iteraciones.
- Un único encargo, sin aclaraciones ni edición humana por historia, con
  evidencia enlazada y publicación sin cuentas ni listados públicos.

## Ruta técnica confirmada

Conservar TypeScript y adoptar LangGraph JS con la integración OpenRouter
de LangChain; React y shadcn/ui para la interfaz y la base de componentes.
SQLite para metadatos locales y archivos para historias, evidencia y capturas.
La ejecución continúa en el servidor al cerrar el navegador. No se implementan
checkpoints para esperar cuota, un planificador de reanudaciones ni recuperación
automática desde una etapa guardada. Conservar la historia publicada y su
evidencia sirve al enlace estable y a la trazabilidad del resultado, no a
reanudar la ejecución. Verificar versiones y capacidades al integrar.

La orquestación sustituye la decisión 2 del ADR 0001 mediante ADR 0003;
React/shadcn concreta la dirección de presentación del ADR 0002.

## Secuencia de trabajo

1. **Preparar la recuperación.** Preservar una copia recuperable del estado
   actual. Consolidar las decisiones en la spec y los ADR pertinentes y crear
   tickets correctivos enlazados a los anteriores, conservando su historia.
   Conservar IDs, noindex y piezas HTTP/contratos que superen revisión; mantener
   mocks únicamente en configuración explícita de pruebas. Sustituir los
   agentes y el constructor que producen contenido predeterminado.
2. **Validar servicios reales.** Preparar configuración local y comprobar
   herramientas, salida estructurada e imágenes con el modelo elegido;
   búsqueda y lectura de documentos con Exa; envío de prueba con Resend.
   Credenciales ausentes o errores deben ser observables, sin activar mocks.
3. **Construir la investigación y la orquestación.** El planificador recibe
   el encargo completo. El investigador busca, lee contenido y contrasta
   evidencia; conserva fuentes, afirmaciones, cifras, desacuerdos y datos del
   cliente con procedencia. Conservar evidencia de la ejecución y registrar
   modelo efectivo, herramientas, tokens, coste y duración. Verificar el traspaso real de la
   evidencia a narrativa/storyboard antes de avanzar al constructor.
4. **Construir la presentación.** Diseñar la entrada y la Historia Visual
   siguiendo la revisión de Hanademi. El agente puede generar escenas propias;
   los visuales deben explicar la evidencia y transformarse al hacer scroll.
   Comprobar desktop y móvil, legibilidad, navegación y enlaces de fuentes.
5. **Cerrar el ciclo de revisión y entrega.** Capturar estados de las escenas,
   revisar narrativa y diseño, emitir correcciones comprobables, reconstruir
   y volver a revisar. Publicar el artefacto revisado y enviar el enlace por
   Resend; comprobar persistencia y funcionamiento al cerrar la página inicial.
6. **Aceptar con evidencia.** Ejecutar el piloto completo con servicios reales
   y una pregunta de otro tema para comprobar adaptabilidad. Registrar resultado,
   fuentes, capturas, correcciones y métricas. Resolver los tickets según esa
   evidencia; pruebas con fixtures o existencia de HTML no bastan.

## Preparación necesaria para las pruebas reales

- Las claves aún no están configuradas; el usuario las pondrá en `.env`.
- Credenciales OpenRouter, Exa y Resend, destinatario fijo y remitente permitido para la
  prueba; dominio verificado si se necesita otro destinatario.
- Orden inicial confirmado: `qwen/qwen3.8-27b:free` → `openai/gpt-6-luna`.

Configurar secretos localmente y fuera del control de versiones; no pedir que
se peguen en el chat ni registrar sus valores en evidencias.

## Política de fallback confirmada en Q17

Ante indisponibilidad o cuota agotada del principal gratuito, intentar el
fallback de pago barato de la lista del usuario y continuar la ejecución.
Q17 autoriza ese uso de pago y sustituye la restricción anterior de alternativas
exclusivamente gratuitas. No esperar el reinicio de cuota ni guardar avances
para retomarlos. Registrar el modelo realmente utilizado y su coste. Si falla
toda la lista, emitir un error técnico observable, sin mocks ni publicación
de una historia ficticiamente aprobada; no se promete disponibilidad ilimitada.

## Tickets correctivos

1. [06 — Encargo a respuesta investigada con fuentes reales](issues/06-servicios-reales-fallback.md).
2. [07 — Encargo a respuesta narrada con storyboard](issues/07-investigacion-narrativa-langgraph.md).
3. [08 — Encargo a Historia Visual con scroll](issues/08-interfaz-historias-visuales.md).
4. [09 — Encargo a Historia Visual revisada y corregida](issues/09-double-check-renderizado.md).
5. [10 — Encargo asíncrono a historia por enlace y email](issues/10-publicacion-aceptacion-real.md).

El usuario aprobó este reparto vertical con `to-tickets`; los bloqueos directos
son 06 → 07 → 08 → 09 → 10. Los criterios y las demostraciones están en los
tickets individuales y en el [reparto aprobado](recovery-tickets-proposal.md).
Las versiones previas se archivaron y los comentarios se conservaron.

Los tickets 01–05 conservan sus comentarios históricos. Su estado resuelto
no acredita que el nuevo piloto haya pasado.

## Preparación realizada

Se preservó la implementación y sus pruebas en
`recovery-backups/implementation-20261002T192355914612Z.tar.gz`, sin archivos
de entorno. El archivo fue abierto y se comprobó su contenido. La spec y los
ADR se actualizaron y se prepararon los tickets 06–10 y `.env.example`.
Las conexiones y el piloto real siguen pendientes de implementación y claves.

## Evidencia de partida

- [Revisión de la implementación y Hanademi](hanademi-review.md).
- [OpenRouter gratuito](openrouter-free-development.md).
- [Orquestación y visuales](orchestration-visual-research.md).
- [Búsqueda y correo](free-search-email-options.md).
- [Spec original](spec.md).
