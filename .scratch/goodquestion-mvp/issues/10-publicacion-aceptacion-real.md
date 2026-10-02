# 10: Del encargo asíncrono a la historia revisada por enlace y email

**What to build:** enviar el encargo, cerrar la página y recibir por Resend
el enlace a su Historia Visual investigada y revisada, accesible y compartible
sin cuentas. Completa la entrega del recorrido verificado en 09.

**Blocked by:** 09 — Del encargo a una Historia Visual revisada y corregida.

**Status:** ready-for-agent

- [ ] Enviar el encargo confirma recepción; el servidor completa la cadena
  al cerrar el navegador. No añadir email, cuentas, aclaraciones o panel de
  progreso a la entrada ni un flujo humano de aprobación por historia.
- [ ] La historia revisada se publica con Enlace Único criptográfico y estable;
  conservar historias terminadas, evidencia y metadatos con SQLite/archivos.
  El enlace sigue funcionando tras reiniciar el servidor.
- [ ] Abrir y compartir el enlace sin contraseña o códigos; emitir noindex
  y nofollow en respuesta y documento y no ofrecer listados públicos.
- [ ] Integrar Resend y configuración local de remitente/destinatario fijo;
  enviar el enlace cuando el artefacto revisado ya está disponible.
  El texto del Encargo no decide el destino del correo.
- [ ] Cambiar destinatario configurado cambia la entrega sin modificar código;
  un fallo de envío es observable y no sustituye el artefacto por un mock.
- [ ] La persistencia del resultado no incorpora checkpoints de ejecución,
  reanudación de encargos interrumpidos ni espera programada por cuota.
- [ ] Una prueba integrada cierra la conexión inicial y comprueba resultado,
  enlace y correo del mismo encargo; comprobar acceso después de reiniciar.
- [ ] El piloto UE/Estados Unidos/China ejecuta todas las etapas con modelos,
  búsqueda/lectura y correo reales, representa los tres ámbitos sin conclusión
  prescrita y conserva fuentes y limitaciones pertinentes.
- [ ] Revisar el piloto en navegador desktop/móvil y conservar capturas,
  evidencia, reportes, correcciones y métricas de toda la ejecución. Verificar
  adaptabilidad con la pregunta de otro tema iniciada en 08.
- [ ] Cerrar solo con evidencia real y evaluación narrativa/visual documentada;
  fixtures y existencia de HTML no acreditan aceptación. No convertir plazos
  orientativos en timeout ni imponer límites de coste, fuentes o correcciones.

**Demostración:** enviar el piloto, cerrar la página, recibir el email real,
abrir/compartir el enlace y verificar su historia y persistencia tras reinicio.
Preparación externa adicional: clave Resend, remitente permitido y destinatario fijo.

## Referencias

- [Spec](../spec.md).
- [Alcance confirmado](../recovery-plan.md).
- [Reparto aprobado](../recovery-tickets-proposal.md).
- [Version anterior preservada](../recovery-backups/tickets-before-vertical-20261002T202245455288Z/10-publicacion-aceptacion-real.md).

## Comments

2026-10-02: las claves aún se configurarán en `.env`; este piloto no se ha
ejecutado ni debe declararse aceptado por preparar estos tickets.

### Publicacion del reparto vertical aprobado (2026-10-02)

El usuario confirmo los cinco cortes y sus dependencias. Este cuerpo sustituye
la division previa por etapas tecnicas; la version anterior esta archivada
y los comentarios se conservan. La aprobacion del reparto no acredita
implementacion ni llamadas reales. Cada criterio sigue pendiente.
