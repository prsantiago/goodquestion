# 06: Integraciones reales con configuración explícita y fallback

Status: ready-for-agent
Type: task
Blocked by: none

## Qué construir

Una configuración validada desde `.env` y adaptadores reales para OpenRouter,
Exa Auto y Resend. Todos los agentes usan Qwen gratuito como principal y GPT-6
Luna como fallback de pago autorizado. Preparar la integración que consumirá
el grafo del ticket 07; no marcar la aplicación completa como real mientras
el pipeline antiguo siga produciendo contenido predeterminado.

## Criterios de aceptación

- [ ] Leer `.env` sin publicar sus valores; variables y errores claros según
  `.env.example`, incluido destinatario fijo y remitente Resend.
- [ ] Usar la integración OpenRouter de LangChain con herramientas, salida
  estructurada validada e imágenes. Todos los agentes comparten principal
  `qwen/qwen3.8-27b:free`; fallback `openai/gpt-6-luna`, en ese orden.
- [ ] Permitir configuración por etapa para producción y registrar el modelo
  efectivo, tokens y coste. No agregar modelos fuera de la lista del usuario.
- [ ] Una prueba controlada demuestra que un fallo del principal intenta el
  fallback; si falla toda la lista, el error permanece observable. No usar
  mocks ni una respuesta predeterminada como recuperación del modo real.
- [ ] Exa Auto permite buscar y leer contenido documental utilizable, con
  URLs y procedencia; Resend permite enviar al destinatario configurado.
- [ ] Fixtures son una configuración explícita de tests. El modo real no
  convierte credenciales ausentes en una demo simulada.
- [ ] No implementar checkpoints, espera de cuota o reanudación de avances.
- [ ] Con claves locales, verificar una herramienta real, JSON Schema, imagen,
  búsqueda/lectura y email. Conservar evidencia de llamadas sin secretos.

## Preparación de aceptación real

El usuario aún no configuró las claves; estarán en `.env`. La implementación
y las pruebas controladas pueden avanzar, pero no cerrar este ticket con
fixtures ni afirmar que pasó una llamada real sin esas credenciales.

## Referencias

- [Plan confirmado](../recovery-plan.md), Q16–Q17.
- [OpenRouter y fallback](../openrouter-free-development.md).
- Corrige la configuración y aceptación histórica de tickets 01 y 05.

## Comments

2026-10-02: creado tras confirmar principal gratuito y fallback de pago.
