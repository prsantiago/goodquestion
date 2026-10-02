# Revisión en Chrome: Hanademi frente al primer MVP

Fecha: 2026-10-02. Revisión solicitada por el usuario durante `grill-with-docs`.

## Alcance y evidencia

Se abrieron las tres páginas en pestañas nuevas de Chrome y se conservaron
abiertas al terminar. Se inspeccionaron capturas del navegador, texto accesible
y estados obtenidos mediante desplazamiento y controles de navegación.

- [Historia local](http://localhost:3000/s/Cq__XyZzQlpoacpL6RGVbtyE).
- [Historia de Hanademi](https://hanademi.com/decks/thesis-there-is-a-gap-between-the-stated-20261002-022627/).
- [Proceso publicado por Hanademi](https://hanademi.com/decks/thesis-there-is-a-gap-between-the-stated-20261002-022627/making/).

Las capturas tienen 1440 × 755 píxeles. Se recorrieron las cuatro escenas y el
pie de fuentes de la historia local. En Hanademi se muestrearon portada, cambios
del primer capítulo, gráfico de evolución y capítulo del edificio, además del
registro de producción. No se revisaron todos sus 37 pasos, móvil, audio o PDF,
ni se auditaron las fuentes originales. Los contadores del making of describen
lo que Hanademi publica, no una observación independiente de su backend.

## Resultado de la comparación

La historia local no cumple la aceptación visual/editorial del MVP en este
caso. Hay defectos funcionales observables además de una composición repetitiva.
Hanademi ofrece una referencia concreta de dirección artística y visualización
por escena; instalar una biblioteca de componentes no reproduce ese trabajo.

| Hallazgo en la historia local | Evidencia | Corrección necesaria |
| --- | --- | --- |
| Primer lienzo vacío bajo un caption de comparación | [Escena 1](review-evidence/local-empty-first-scene.jpg) | Diseño debe representar datos disponibles o construir una escena explicativa pertinente; no dejar un placeholder presentado como gráfico |
| Comparación de inversión con un eje aislado, sin barras, valores ni etiquetas | [Escena 2](review-evidence/local-empty-bar-scene.jpg) | Corregir la unión entre evidencia, storyboard y visual; verificar resultado renderizado |
| Línea temporal con un trazo, sin hitos o valores | [Escena 3](review-evidence/local-empty-timeline.jpg) | Seleccionar un visual compatible con la evidencia y completar sus estados |
| Bibliografía vacía y cero enlaces en toda la página, pese a afirmar procedencia verificable | [Fuentes](review-evidence/local-empty-sources.jpg); conteo en navegador: 0 elementos link | Storytelling debe retirar la afirmación falsa de verificabilidad y usar únicamente respaldo disponible; diseño debe mostrar las fuentes existentes |
| La portada declara cuatro escenas y describe un recorrido de cinco | [Portada](review-evidence/local-cover.jpg) | Derivar metadatos del resultado final y revisar coherencia después de las correcciones |
| El relato promete comparar UE, Estados Unidos y China, pero no presenta una comparación sustentada sobre China | Texto accesible del artefacto | Storytelling debe responder el encargo completo o hacer explícita la laguna usando la evidencia disponible |
| Conclusiones generales sobre talento y ventaja europea sin cifras ni respaldo navegable | Escenas 3 y 4 | Revisar afirmación por afirmación contra la evidencia existente; ajustar certeza, alcance y texto |
| Cada paso repite tarjeta, título y conclusión; la matriz final es una clasificación conceptual sin datos que sitúen a los actores | [Veredicto](review-evidence/local-verdict.jpg) | Rediseñar composición y progresión; una matriz conceptual debe identificarse como tal y explicar sus criterios |

La falta de enlaces no prueba por sí sola que nunca hubo una llamada externa,
pero sí demuestra que este artefacto no ofrece respaldo consultable al lector.
Las conclusiones sobre código y mocks se documentan aparte en
[recovery-design.md](recovery-design.md).

## Qué enseña la referencia

La [portada de Hanademi](review-evidence/hanademi-cover.jpg) establece una
pregunta editorial con fotografía, tipografía dominante y paleta temática.
En el capítulo inicial, figuras humanas se agrupan por preferencias y luego se
recomponen como audiencias de televisores; las leyendas explicitan la unidad de
cada representación. [Estado inicial](review-evidence/hanademi-first-chapter.jpg),
[segundo estado](review-evidence/hanademi-first-chapter-step2.jpg),
[tercer estado](review-evidence/hanademi-first-chapter-step3.jpg).

El gráfico temporal incorpora series conforme avanza la explicación;
otro capítulo usa ventanas iluminadas para representar grupos de adultos.
[Serie inicial](review-evidence/hanademi-line-chapter.jpg),
[serie añadida mediante scroll](review-evidence/hanademi-line-chapter-step2.jpg),
[edificio](review-evidence/hanademi-apartment-chapter.jpg).

Interpretación de diseño: escala, color, metáfora y transición tienen una
función explicativa. Hay una base visual coherente, pero las escenas no dependen
de una única tarjeta. El texto visible de cada estado concentra una idea y
resalta sus cifras o actores. GoodQuestion necesita construir esa relación
entre argumento, datos y visuales.

La comparación estética no acredita todas las conclusiones de la referencia.
Por ejemplo, confrontar una encuesta multinacional con audiencias de TV de un
país exige explicar poblaciones y periodos: su yuxtaposición no demuestra que
se midió a las mismas personas ni una relación causal. Ese cuidado también
debe formar parte de la revisión narrativa de GoodQuestion.

## Método que se puede incorporar

Según su [making of](https://hanademi.com/decks/thesis-there-is-a-gap-between-the-stated-20261002-022627/making/),
la producción descompuso el encargo en siete argumentos y cuarenta preguntas,
consultó 91 fuentes y conservó 389 hechos, 202 con historia temporal. El
storyboard definió once capítulos, su metáfora visual y una paleta temática.
Declara construcción paralela por capítulo y revisión con capturas de 37 pasos,
seguida de cinco capítulos redibujados. Se observó el registro con miniaturas
del resultado revisado. [Captura](review-evidence/hanademi-making-second-look.jpg).

Aplicación propuesta, sin convertir esos números en cuotas:

1. **Planificación:** preguntas investigables, argumentos, contraargumentos y
   criterios de cobertura derivados del encargo completo.
2. **Investigación:** búsqueda y lectura efectivas; conservar hechos, contexto,
   fragmentos y procedencia. Mantener series temporales cuando sean pertinentes.
3. **Storytelling/storyboard:** seleccionar el argumento y la evidencia que
   explica cada escena; definir visual, unidades, estados y relación con texto.
   La composición y cantidad de escenas dependen de la pregunta.
4. **Diseño:** crear y construir los visuales de las escenas con una dirección
   artística común. La construcción paralela es una posibilidad técnica, no un
   requisito confirmado; depende de cuotas externas y coordinación.
5. **Double check:** evaluar la historia construida mediante estados del
   navegador, detectar defectos y encargar correcciones concretas.

Voz, traducción y exportación no se incorporan al MVP por aparecer en Hanademi.
Los tiempos publicados tampoco se convierten en SLA ni timeout del producto.

## Cambios propuestos para el ciclo de correcciones

La política confirmada por el usuario es iterar y entregar un artefacto;
no terminar por agotar un número fijo de correcciones. La investigación sigue
fuera del circuito de devolución del double check.

### Material que recibe el revisor

- Encargo completo, narrativa, storyboard y evidencia ya investigada.
- Artefacto construido, estados visuales y capturas identificadas por escena
  y paso; incluir transiciones relevantes, no solo la portada.
- Fuentes y referencias de afirmaciones/cifras, con unidades y alcance.
- Informe anterior y cambios realizados para comprobar cada corrección.

### Revisión narrativa

- ¿La historia responde a los actores y dimensiones del encargo?
- ¿Cada afirmación central y cifra coincide con la evidencia disponible?
- ¿Se representan correctamente periodos, poblaciones, unidades, incertidumbre,
  proyecciones, datos del cliente y desacuerdos relevantes?
- ¿Cada paso añade una idea y acompaña la transformación que ve el lector?
- ¿Portada, resumen, metadatos y conclusión coinciden con el artefacto actual?

### Revisión visual y de funcionamiento

- Detectar escenas vacías, gráficos sin datos, etiquetas cortadas, superposición,
  contraste insuficiente y ausencia de fuentes.
- Comprobar que escalas, leyendas y relaciones representadas expresan los datos;
  el color o la animación no deben sugerir una conclusión distinta.
- Recorrer los pasos hacia delante y hacia atrás; revisar estado, texto y visual
  coordinados, no únicamente atributos HTML o existencia de un SVG.
- Evaluar composición editorial: jerarquía, espacio, legibilidad, variedad
  pertinente y relación entre visual y argumento.
- Incorporar revisión móvil al futuro piloto de aceptación. Esta sesión no la
  ejecutó; no registrar PASS de móvil a partir de capturas de escritorio.

### Devolución y nueva revisión

Cada corrección identifica destino (storytelling o diseño), escena/paso,
defecto observable, respaldo o captura y criterio para comprobar la reparación.
Ejemplo: «Escena 2: existe un eje sin datos representados. Vincular las cifras
comparables disponibles, con unidad y fuente; si no hay cifras comparables,
cambiar la explicación y el visual. La captura corregida debe mostrar el
resultado pertinente, sin inventar valores».

Storytelling corrige argumento, certeza y storyboard. Diseño corrige
composición, visual y comportamiento. Se reconstruye el artefacto, se capturan
los estados modificados y se revisan las correcciones junto con posibles
regresiones del conjunto. El circuito continúa sin contador editorial fijo.

Si se repite un defecto, el siguiente encargo debe replantear su solución,
no volver a pedir un cambio idéntico sin comprobar su efecto. Los errores
transitorios de APIs y cuotas se gestionan mediante espera/recuperación
persistente; no equivalen a aprobar una historia ni a activar un mock.

No se garantiza terminación matemática del circuito ni disponibilidad externa.
La política acordada expresa el objetivo de entrega y excluye abandonar
por un presupuesto de correcciones. La recuperación operativa completa
sigue pendiente de concreción.

## Implicación de la decisión Q6

Una base compartida puede encargarse de tipografía, fuentes, controles y scroll.
El agente de diseño podría componer recursos existentes y generar escenas o
SVG propios cuando la explicación lo requiera. Eso permitiría, por ejemplo,
representar redes de talento o evolución de inversión con composiciones
distintas, en lugar de encajar todo en el catálogo actual.

Generar código propio da más libertad y exige compilar, probar y corregir cada
artefacto. Componer solo componentes previamente construidos simplifica esa
validación, pero limita los visuales a los recursos disponibles. shadcn puede
ayudar con componentes de interfaz en ambas alternativas; no decide el argumento
ni crea por sí solo las metáforas visuales. Estas implicaciones se presentaron
al usuario; después de la revisión aceptó una base compartida con libertad de
crear visuales propios y compilación/revisión por artefacto. La decisión se
registra en [ADR 0002](../../docs/adr/0002-visual-story-generation-and-rendered-review.md).

## Consecuencias para la recuperación

- Sustituir o rediseñar el constructor actual y el revisor basado en cadenas
  HTML; conservar rutas, enlaces y piezas independientes que superen revisión.
- La aceptación de este caso está contradicha por defectos visibles. Las
  pruebas deterministas anteriores no cierran la validación del producto.
- El ADR 0001 requiere reapertura en orquestación y tratamiento del double
  check. Su decisión de presentación queda sustituida por ADR 0002 tras la
  aceptación del usuario. Esto no acepta un nuevo stack completo.
- Se conservan los comentarios anteriores de los tickets como evidencia
  histórica y se añaden los hallazgos; no se borra código durante la entrevista.
