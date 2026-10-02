# ADR 0002: Historias específicas sobre una base visual compartida

Estado: Accepted. Fecha: 2026-10-02.

La primera historia del MVP dejó visuales vacíos y repitió una composición
fija. Después de revisar Hanademi y explicar el coste de compilar y comprobar
cada artefacto, el usuario aceptó una base compartida de componentes con
libertad para crear composiciones y visuales propios por Historia Visual.
Se prioriza esa capacidad expresiva frente a restringir todas las preguntas
al catálogo del constructor actual; compartir recursos comunes conserva
parte del ahorro de reutilización.

El double check revisa narrativa y estados renderizados contra la evidencia
disponible, encarga correcciones específicas a storytelling o diseño y vuelve
a revisar el artefacto. No reabre investigación ni termina por un contador
editorial fijo. Compilación y comprobación en navegador son parte del trabajo
necesario para entregar visuales generados, no pasos de aprobación humana.

Esta decisión sustituye la restricción de presentación exclusivamente nativa
de la decisión 4 del ADR 0001: las herramientas de construcción se elegirán
para servir a las escenas. Q16 confirma React/shadcn para interfaz y base de
componentes. Las escenas propias no quedan restringidas al catálogo anterior.

Evidencia y alternativas: [revisión comparativa](../../.scratch/goodquestion-mvp/hanademi-review.md)
y [registro de decisiones](../../.scratch/goodquestion-mvp/recovery-design.md).
