# 08: Interfaz cuidada e Historias Visuales específicas

Status: ready-for-agent
Type: task
Blocked by: 07 para integrar una historia investigada

## Qué construir

Entrada y base visual con React/shadcn, y un constructor que permita al agente
componer visuales propios según la narrativa y evidencia. La dirección visual
se toma de Hanademi; las tarjetas actuales no cumplen el objetivo.

## Criterios de aceptación

- [ ] La entrada conserva un solo campo y envío, sin email, cuentas, preguntas
  posteriores ni un nuevo panel de progreso para el cliente.
- [ ] Composición, tipografía, color, escala y jerarquía tienen una dirección
  visual coherente en desktop y móvil, verificada mediante capturas.
- [ ] El agente puede generar escenas y transformaciones propias sobre una
  base compartida; no limitarlo al catálogo visual actual o una plantilla fija.
- [ ] Los gráficos contienen datos y explican relaciones respaldadas por
  evidencia; todos los estados del scroll representan cambios narrativos.
- [ ] Compilar y abrir cada historia generada; un contenedor vacío, eje sin
  datos o línea sin hitos cuenta como fallo de construcción.
- [ ] Fuentes y cifras enlazadas funcionan; no anunciar verificabilidad sin
  enlaces. Mostrar matices sin saturar el recorrido principal.
- [ ] Preservar acceso al contenido esencial y legibilidad al recorrerlo,
  comprobar tamaños móviles y preferencias de reducción de movimiento.
- [ ] Una pregunta distinta del piloto obtiene una composición pertinente,
  sin etiquetas ni conclusiones de UE/IA codificadas como contenido universal.

## Referencias

- [ADR 0002](../../../docs/adr/0002-visual-story-generation-and-rendered-review.md).
- [Revisión visual con capturas](../hanademi-review.md).
- Corrige el ticket histórico 03; dirección confirmada en Q6 y Q16.

## Comments

2026-10-02: la base de interfaz puede diseñarse antes de integrar el ticket 07;
su aceptación final exige una Historia Visual con evidencia real.
