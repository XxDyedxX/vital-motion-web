# Vital Motion — puerta de entrada a Beta 0.1

Estado: borrador operativo para revisión del responsable. Solo datos ficticios hasta aprobación de los requisitos de salida. No es una política de privacidad publicada ni un consentimiento válido.

## Aviso de privacidad: información que debe completarse antes del piloto
- Responsable del tratamiento: [nombre legal, datos de contacto y canal de derechos].
- Finalidad: seguimiento del programa de ejercicio, cargas, esfuerzo, dolor y tolerancia; no monitorización de urgencias.
- Categorías: identidad y acceso, programa, historial de ejercicio, respuestas de salud opcionales. Minimizar datos y evitar texto clínico innecesario.
- Base jurídica y condición habilitante para datos de salud: [determinar y documentar con asesoría competente]. Si se utiliza consentimiento explícito, obtenerlo libremente, de forma informada, específica, verificable y revocable.
- Destinatarios: profesional autorizado y proveedores necesarios. Verificar contratos de tratamiento y transferencias internacionales; Supabase está en us-east-2 (EE. UU.).
- Plazo y criterios de conservación: [definir con arreglo a obligaciones profesionales aplicables]. No prometer eliminación indiscriminada si existe obligación legal de conservar.
- Derechos y reclamaciones: acceso, rectificación, eliminación cuando proceda, oposición y demás derechos aplicables; canal de solicitud y verificación proporcional de identidad. Informar sobre la SPDP.
- Seguridad: acceso por vínculo, restricciones de escritura, cifrado de exportaciones, gestión de incidentes; no prometer seguridad absoluta.
- La participación en la prueba será voluntaria y no condicionará la atención. No usar para urgencias, decisiones automáticas ni sustituir la evaluación clínica.

## Recuperación y respaldo
- Configurar y probar SMTP, correo real verificado, URL de recuperación autorizada y restablecimiento de contraseña. Nunca solicitar contraseñas por mensajes.
- Mantener las cuentas demo separadas. El administrador verifica identidad y gestiona recuperación desde Supabase Auth mediante un procedimiento autorizado; no enviar contraseñas temporales por canales inseguros.
- Exportación cifrada de registros ficticios disponible en Alpha 0.7.1. No contiene cuentas Auth ni esquema, roles, configuración, claves o funciones. No equivale a una copia completa.
- Antes de Beta: realizar respaldo de base y configuración con las herramientas oficiales de Supabase, custodiar cifrado fuera de GitHub, restaurar en entorno aislado y verificar integridad, permisos y accesibilidad. No restaurar sobre el entorno activo para probar.
- Definir responsable, frecuencia de respaldo, conservación, tiempo objetivo de recuperación y gestión de incidentes.

## Criterios de salida
- [ ] Aviso de privacidad final revisado, base jurídica documentada y, cuando proceda, consentimiento verificable.
- [ ] Contratos y transferencia internacional evaluados.
- [ ] Recuperación real de cuenta probada y controles de contraseñas/MFA evaluados.
- [ ] Respaldo completo cifrado y restauración aislada comprobada.
- [ ] Proceso de acceso, rectificación, retirada del vínculo y eliminación cuando corresponda, verificado.
- [ ] Revisión de seguridad de extremo a extremo, incluida administración de GitHub/Supabase.
- [ ] Cuentas y programa piloto creados con autorización de la participante, separados de demo.
- [ ] No habilitar datos reales hasta resolver lo anterior.

Referencias: https://www.spdp.gob.ec/docs/normativa/lopdp/lopdp/ ; https://supabase.com/docs/guides/auth/auth-smtp ; https://supabase.com/docs/guides/platform/backups
