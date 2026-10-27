# Handoff: Diagnóstico de fallo en Ticket 06 (Encargo ede4fc20)

**Fecha:** 2026-10-03  
**Objetivo de la nueva sesión:** Diagnosticar y corregir el fallo terminal por desbordamiento de contexto y falta de observabilidad observado en la segunda ejecución del Ticket 06.  
**Skill recomendada:** `diagnosing-bugs` (`/Users/chachin/.gemini/config/skills/diagnosing-bugs/SKILL.md`).  
**Alcance aislado:** Esta sesión se enfoca exclusivamente en este bug y su instrumentación de logs. El diseño y desglose de los tickets 07–10 queda formalmente separado y pausado en la sesión de grilling principal.

---

## 1. Identificadores y registros

- **Job ID:** `ede4fc2085744ddee727eb37dbe11192c3ac871b4271d224`
- **Archivo de traza conservado:** [`data/research/ede4fc2085744ddee727eb37dbe11192c3ac871b4271d224.json`](../../data/research/ede4fc2085744ddee727eb37dbe11192c3ac871b4271d224.json)
- **Tamaño del archivo:** 5,68 MB (1.921 líneas)
- **Ruta de la aplicación:** `http://localhost:3106/` (`src/server/main.ts`)

---

## 2. Encargo del usuario

```text
¿Porque la basura electrónica es un problema en México y como la nanotecnología, Inteligencia artificial y otras tecnologías emergentes nos ayudarán a mejorar las cadenas de suministro?
```

---

## 3. Síntomas observados y hallazgos preliminares

1. **Error terminal devuelto al usuario:**
   ```text
   All authorized models failed (inclusionai/ling-3.1-flash: HTTP_400, stealth/space-bunny-alpha: INVALID_SCHEMA); no research response was generated
   ```
2. **Causa raíz técnica (Fallo de planificación y ejecución multidimensional, NO del LLM):**
   - **Aclaración fundamental:** El fallo **no se debió a incapacidad o falta de inteligencia del LLM**, sino a que **el pipeline no supo planear adecuadamente ni ejecutar eficientemente varias dimensiones de una pregunta compleja**.
   - El encargo abarca múltiples aristas y temas interconectados (e-waste, México, nanotecnología, IA, logística de suministros).
   - El planificador (`planning`) desglosó **6 dimensiones** (`D1` a `D6`) con **20 directivas de búsqueda** sin acotar prioridades ni profundidad.
   - El nodo `consult` ejecutó búsquedas en Exa y descargó **81 documentos completos**, sumando **5.477.767 caracteres (~5,5 MB de texto)**.
   - El nodo `synthesize` intentó inyectar los extractos de los 81 documentos en el prompt hacia OpenRouter (~972.000 caracteres, más de 240.000 tokens).
   - `inclusionai/ling-3.1-flash` rechazó la petición con `HTTP 400` (`context_length_exceeded` / payload demasiado grande para el modelo).
   - El fallback `stealth/space-bunny-alpha` recibió el mismo payload masivo y devolvió `INVALID_SCHEMA`.
3. **Defecto de observabilidad (Terminal a ciegas):**
   - Durante los más de 4 minutos que tomó descargar 81 documentos e invocar a los modelos, el servidor corriendo en `PORT=3106 node --env-file=.env dist/server/main.js` no emitió ningún log en `stdout`/`stderr`.
   - El usuario no tuvo visibilidad de cuántas búsquedas se estaban haciendo, cuántos documentos se leyeron, ni la causa del fallo HTTP 400 hasta que un agente inspeccionó el JSON en disco.

---

## 4. Guía de diagnóstico recomendada con `diagnosing-bugs`

Seguir las 6 fases de la skill:

1. **Fase 1 (Feedback loop estrecho y determinista):**
   - Construir una prueba o script reproducible rápido que ejercite `ResearchAnswerPipeline.run` con el contenido del registro `ede4fc20...json` (usando un mock de búsqueda que cargue los documentos ya guardados en el JSON) sin tener que esperar a que Exa vuelva a descargar 81 páginas de la web.
2. **Fase 2 (Reproducir y minimizar):**
   - Confirmar el fallo `HTTP 400` aislando la llamada a `model.generateStructured` con el prompt sobredimensionado.
   - Determinar el límite máximo de contexto seguro admitido por `inclusionai/ling-3.1-flash` (ej. ~30.000–50.000 tokens).
3. **Fase 3 (Hipótesis de solución):**
   - *H1 (Tope de documentos/extractos):* Limitar el número total de documentos/pasajes inyectados en la síntesis a los N más relevantes (ej. máx. 10–12 documentos, top 20 pasajes).
   - *H2 (Tope de búsquedas/dimensiones en el plan):* Restringir el número de queries simultáneas o agruparlas.
   - *H3 (Observabilidad y Terminal Logging):* Instrumentar logs con timestamp en `src/orchestrator/research-answer.ts` y `src/server/main.ts` (`[PLAN]`, `[SEARCH]`, `[FETCH]`, `[SYNTHESIS]`, `[RETRY]`, `[ERROR]`).
4. **Fase 4 (Instrumentación):**
   - Implementar logging en tiempo real con prefijo estructurado para no dejar al operador a ciegas.
5. **Fase 5 (Fix y regression test):**
   - Añadir una prueba de regresión para encargos multidimensionales que verifique que el volumen documental se acota dentro de la ventana de contexto sin superar límites ni perder trazabilidad.
6. **Fase 6 (Validación y limpieza):**
   - Re-ejecutar el encargo `ede4fc20` y comprobar que se resuelve con respuesta respaldada y visibilidad en consola.

---

## 5. Separación con la sesión de Grilling (Tickets 07–10)

- La sesión de grilling para la planificación de la segunda iteración (Tickets 07 al 10) queda en estado de **espera/pausa**.
- El consenso previo alcanzado se mantiene intacto: **Opción A (Separación por capas comprobables: motor/infraestructura determinista primero, luego agentes generativos)**.
- Una vez estabilizado este bug y activado el logging en la sesión de diagnóstico, se retomará el grill para subdividir los tickets 07 al 10 sobre un pipeline robusto y observable.
