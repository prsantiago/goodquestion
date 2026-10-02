# 07: Investigación y narrativa reales coordinadas con LangGraph

Status: ready-for-agent
Type: task
Blocked by: 06

## Qué construir

Sustituir el núcleo actual por planificación, investigación y storytelling
con LangGraph JS. El resultado debe surgir del encargo completo y documentos
realmente consultados, sin conclusiones sobre IA incrustadas en el código.

## Criterios de aceptación

- [ ] El planificador recibe la pregunta y todo el contexto/datos del encargo;
  las heurísticas del parser no recortan su entrada canónica.
- [ ] El investigador puede iterar entre búsqueda y lectura mediante herramientas
  según el plan, cuestionar la premisa y contrastar afirmaciones decisivas.
- [ ] El modelo recibe contenido consultado; un listado de títulos/URLs no
  sustituye evidencia. Conservar fuentes, contenido relevante y procedencia.
- [ ] Distinguir mediciones, proyecciones, desacuerdos, fuentes únicas y datos
  del cliente. No declarar cobertura completa con evidencia inexistente.
- [ ] Storytelling recibe evidencia, plan y encargo; desarrolla argumento,
  estructura y storyboard específicos, sin cinco escenas obligatorias.
- [ ] Los traspasos se validan; los fallos del modelo son visibles y usan el
  fallback acordado, sin contenido determinista oculto como recuperación.
- [ ] Registrar artefactos y métricas para trazabilidad, sin recuperación de
  ejecución desde checkpoints ni espera programada por cuota.
- [ ] Una prueba con fuentes controladas demuestra uso de su contenido y
  procedencia; el piloto real demuestra búsqueda, lectura y narrativa fundada.

## Referencias

- [ADR 0003](../../../docs/adr/0003-langgraph-real-pipeline.md).
- [Plan confirmado](../recovery-plan.md) y tickets históricos 01–02.
- [Making of y revisión de Hanademi](../hanademi-review.md).

## Comments

2026-10-02: no resolver por número de tests, URLs o existencia de una página.
