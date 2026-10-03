# Nueva configuración de modelos: revisión

Fecha: 2026-10-03. Referencia WIP contra `ee9884f`.
Usuario: `inclusionai/ling-3.1-flash` → `stealth/space-bunny-alpha`.

## Standards

PASS. Ninguna violación explícita ni olor material nuevo del baseline Fowler.
La lista autorizada permanece centralizada; ADR, código, configuración,
documentación, ticket y pruebas coinciden. Configuración compartida en desarrollo.

## Spec

PASS para la sustitución autorizada. Lista exclusiva de los dos nuevos modelos,
en el orden solicitado. Ningún faltante ni cambio fuera del alcance. La revisión
de código no acredita la aceptación real en navegador, registrada por separado.

Resumen: Standards 0 hallazgos; Spec 0 hallazgos de código. Revisores
independientes, solo lectura, sin pruebas ni acceso a `.env`. Build/typecheck
correctos; 101 pruebas en 20 archivos PASS.

## Ajuste de razonamiento: revisión adicional

Referencia WIP contra `d3d4a64`. Standards PASS, Spec PASS, cero hallazgos.
El adaptador desactiva el razonamiento opcional de Ling y usa el esfuerzo bajo
admitido de Space Bunny. Los revisores confirman que se mantienen lista,
fallback, métricas y todas las validaciones de respaldo. La prueba de petición
HTTP pasó RED→GREEN. Suite actual: 102 pruebas en 20 archivos; build/typecheck
correctos. La ejecución anterior agotó 12.000 tokens por cada modelo sin texto
útil; el catálogo confirmó el razonamiento opcional/obligatorio respectivamente.

## Citas numéricas y feedback: revisión adicional

Referencia WIP contra `8bb6d6d`. Standards PASS, Spec PASS, sin defectos de
código. Se admite únicamente el espacio antes de `%` en comparación numérica;
la validación de citas literales no cambia. Los rechazos identifican la cifra
y tienen prioridad en el prompt. El borrador rechazado no se vuelve a presentar
como ancla de síntesis, pero permanece en la traza. Suite: 103 pruebas PASS.

Ambos revisores señalaron una incoherencia del fixture porcentual, que aún
mencionaba kWh en el párrafo externo. Se corrigió a `%`; el dato del cliente
sigue identificado por separado en kWh. Prueba integrada corregida PASS.

## Fallback por salida sin respaldo: revisión adicional

Referencia WIP contra `cc0d02b`. Standards PASS y Spec PASS, cero hallazgos.
El callback genérico de validación mantiene las reglas documentales en el
pipeline y permite al adaptador rechazar `INVALID_OUTPUT` antes de intentar
el fallback autorizado. Se conservan borradores y motivos; los controles
posteriores estructurales y semánticos permanecen obligatorios. No hay
aprobación prematura ni alcance ajeno al ticket 06. Pruebas del adaptador y
HTTP RED→GREEN; suite completa actual: 104 pruebas PASS, build/typecheck PASS.

## Dimensiones de datos aportados: revisión adicional

Referencia WIP contra `202ac00`. Standards PASS y Spec PASS, cero hallazgos.
Se elimina la obligación de buscar por cada dimensión, que exigía verificación
externa de datos aportados pese al encargo. El plan sigue exigiendo búsquedas,
IDs válidos y lectura externa. La evaluación de cobertura y sus lagunas no
cambia; los datos del cliente no acreditan por sí solos cobertura externa.
Prueba HTTP RED→GREEN. Suite: 105 pruebas PASS; build/typecheck PASS.

## Puntuación y corrección tras ambos rechazos

Referencia WIP contra `7145af3`. Standards PASS y Spec PASS, cero hallazgos.
La comparación numérica admite puntuación final y rechaza continuación decimal.
Si ambos modelos entregan borradores rechazados, sus motivos vuelven al grafo
con `needsCorrection: true`; sin borrador el fallo de servicio es terminal.
No se altera coincidencia literal, contraste semántico ni límite técnico sin
aprobación. Dos regresiones HTTP RED→GREEN. Suite: 106 pruebas PASS;
build/typecheck PASS. Aceptación real registrada aparte.

## Respaldo semántico y limitaciones explicativas

Referencia WIP contra `a675634`. Standards PASS y Spec PASS, cero hallazgos.
Un audit real había marcado todas las afirmaciones y respuesta respaldadas,
pero anotó limitaciones en `issues`; rechazar cualquier comentario causaba
reescrituras pese a admitir el ticket respuestas calificadas y sin cuota de
fuentes. Ahora las decisiones son los indicadores completos `supported` y
`answerSupported`, junto a la evaluación válida de cobertura/contraste; los
comentarios permanecen en lagunas visibles. Citas inválidas o indicadores
negativos continúan bloqueando. Regresión HTTP RED→GREEN, caso negativo
semántico permanece protegido. Suite 107 pruebas PASS; build/typecheck PASS.
