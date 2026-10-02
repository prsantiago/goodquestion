# ADR 0003: Orquestación real con LangGraph

Estado: Accepted. Fecha: 2026-10-02, confirmado en Q16–Q17.

La cadena de clases propia de la primera implementación ocultaba fallos con
contenido predeterminado y no acreditaba investigación ni revisión visual
reales. Se adopta LangGraph JS con la integración OpenRouter de LangChain
para coordinar planificación, herramientas de investigación, narrativa,
diseño y correcciones, manteniendo TypeScript y las piezas HTTP reutilizables.
Se acepta el coste de integrar un framework para hacer explícitos los traspasos
y bucles de herramientas/revisión; sustituye la decisión 2 del ADR 0001.

La configuración separa etapas para permitir modelos distintos en producción.
Durante desarrollo todas usan Qwen gratuito como principal y GPT-6 Luna de
pago como fallback elegido por el usuario. Q17 descarta guardar avances para
esperar cuota y reanudar: no añadir checkpointers ni un servicio de reanudación.
Historias y evidencia se conservan para acceso y trazabilidad. Las correcciones
editoriales vuelven a storytelling/diseño, nunca a investigación, y no aprueban
por agotar un contador.

Alcance y criterios: [plan confirmado](../../.scratch/goodquestion-mvp/recovery-plan.md).
