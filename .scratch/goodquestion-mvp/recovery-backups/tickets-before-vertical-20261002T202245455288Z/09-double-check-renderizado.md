# 09: Double Check de narrativa y estados renderizados

Status: ready-for-agent
Type: task
Blocked by: 08

## Qué construir

Sustituir el chequeo de fragmentos HTML por revisión de la narrativa contra
evidencia y de los estados renderizados de la historia. Integrar feedback
comprobable a storytelling/diseño, reconstrucción y nueva revisión.

## Criterios de aceptación

- [ ] Revisar estados pertinentes de cada escena con capturas y contenido
  narrativo, usando el modelo configurado con visión para revisión visual.
- [ ] Comprobar coherencia de argumento, cifras, unidades, fuentes, visuales,
  legibilidad y transformaciones de scroll; HTML válido no significa calidad.
- [ ] Cada defecto tiene escena/estado, responsabilidad, cambio solicitado
  y criterio observable para comprobar que se corrigió.
- [ ] Enviar correcciones a storytelling o diseño y volver a evaluar el
  artefacto reconstruido. No devolver a investigación ni exigir edición humana.
- [ ] No imponer un máximo editorial que termine sin corregir o anuncie PASS
  al agotarse. Los límites del framework no deben convertirse en ese máximo.
- [ ] No publicar como terminada una historia con revisión fallida pendiente.
  El objetivo es entregar el artefacto corregido, no abandonar por contador.
- [ ] Un defecto visual/narrativo controlado genera feedback, corrección y
  verificación del resultado; guardar capturas y reportes de ambas revisiones.
- [ ] Errores de API usan el fallback del ticket 06; no agregar guardado de
  avances y reanudación por cuota como sustituto de continuar la ejecución.

## Referencias

- [Revisión de Hanademi](../hanademi-review.md), Q11 y Q17.
- [Plan confirmado](../recovery-plan.md); corrige el ticket histórico 04.

## Comments

2026-10-02: conservar los reportes de fallos y correcciones como evidencia;
esto no introduce checkpoints ni un flujo humano de aprobación por historia.
