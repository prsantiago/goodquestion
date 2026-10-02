# 08: Del encargo a una Historia Visual específica que evoluciona con el scroll

**What to build:** enviar una pregunta y obtener una página diseñada por el
agente a partir de su investigación y Storyboard, con visuales que explican
la respuesta y se construyen o transforman al desplazarse.

**Blocked by:** 07 — Del encargo a una respuesta narrada con storyboard.

**Status:** ready-for-agent

- [ ] El recorrido completo pasa Narrativa, Storyboard y Evidencia al agente
  de diseño/construcción, usando la configuración/fallback del recorrido real.
- [ ] Base React/shadcn compartida y libertad para composiciones y código
  visual específicos por historia; no restringir al catálogo del constructor
  anterior, tarjetas repetidas o una plantilla fija.
- [ ] La dirección visual incorpora jerarquía, tipografía, escala, espacio,
  color y transiciones siguiendo los criterios observados en Hanademi.
- [ ] Cada visual expresa una relación pertinente y respaldada por evidencia;
  escalas, unidades, etiquetas, leyendas y comparaciones coinciden con los datos.
  Ejes sin datos, escenas vacías o líneas sin hitos cuentan como defectos.
- [ ] Los pasos de scroll coordinan texto y cambios del visual. Recorrer hacia
  delante y atrás conserva estados coherentes; una animación decorativa aislada
  no cumple el requisito de explicación visual.
- [ ] Compilar y abrir el artefacto generado y corregir fallos de construcción;
  guardar la Historia Visual y la evidencia necesaria para relacionarla con
  sus fuentes. No incorporar recuperación de ejecución desde checkpoints.
- [ ] Fuentes y cifras tienen enlaces funcionales; proyecciones, desacuerdos,
  evidencia limitada y datos del cliente mantienen sus distinciones.
- [ ] La historia es legible y utilizable en desktop y móvil y mantiene acceso
  al contenido esencial, incluyendo reducción de movimiento.
- [ ] Pruebas del recorrido comprueban datos, enlaces y coordinación narrativa;
  una ejecución real con investigación produce una Historia Visual recorrida
  en navegador, con capturas de estados y tamaños relevantes.
- [ ] Una pregunta de otro tema produce una explicación visual pertinente,
  sin heredar etiquetas o conclusiones de UE/IA. Registrar modelo y métricas
  del diseño junto con los resultados de la ejecución.

**Demostración:** enviar un encargo, abrir su Historia Visual y recorrer
transformaciones coordinadas, fuentes y presentación en desktop y móvil.

## Referencias

- [Spec](../spec.md).
- [Alcance confirmado](../recovery-plan.md).
- [Reparto aprobado](../recovery-tickets-proposal.md).
- [Version anterior preservada](../recovery-backups/tickets-before-vertical-20261002T202245455288Z/08-interfaz-historias-visuales.md).

## Comments

2026-10-02: la base de interfaz puede diseñarse antes de integrar el ticket 07;
su aceptación final exige una Historia Visual con evidencia real.

### Publicacion del reparto vertical aprobado (2026-10-02)

El usuario confirmo los cinco cortes y sus dependencias. Este cuerpo sustituye
la division previa por etapas tecnicas; la version anterior esta archivada
y los comentarios se conservan. La aprobacion del reparto no acredita
implementacion ni llamadas reales. Cada criterio sigue pendiente.
