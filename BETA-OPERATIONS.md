# Vital Motion — Preparación operativa Beta 0.1
Fecha de revisión: 26 de diciembre de 2026. Estado: NO habilitado para datos reales.
Este documento es un modelo público sin información de pacientes, no una política definitiva ni una certificación legal.

## 1. Aviso de privacidad: borrador para revisión
**Responsable:** [nombre legal o razón social], [contacto de derechos], [domicilio profesional si corresponde].
**Finalidad:** gestionar el programa individual de ejercicio y revisar el esfuerzo, la ejecución y la tolerancia. Evaluar la usabilidad del piloto es una finalidad separada, voluntaria y limitada a retroalimentación necesaria. No usar registros para publicidad, entrenamiento de modelos, investigación, rankings ni terceros no informados.
**Datos:** correo y datos mínimos de acceso, identificador, programa, cargas, repeticiones, tiempos, RIR/RPE y respuestas opcionales sobre dolor y tolerancia. Evitar diagnósticos, fotos, documentos identificativos y texto libre innecesario. La aplicación no es un canal de urgencias ni sustituye la valoración clínica.
**Base jurídica:** [documentar base legitimadora y condición aplicable a salud, arts. 7, 26, 30 y 31 LOPDP]. La participación en el piloto es opcional y no condiciona la atención. La aceptación de un aviso no sustituye la base jurídica.
**Acceso y proveedores:** profesional asignado, titular y personal autorizado estrictamente necesario; Supabase para Auth y almacenamiento en EE. UU. (us-east-2), GitHub Pages para servir código estático, [proveedor de correo cuando se configure]. Revisar contratos, subencargados y transferencias internacionales antes de recoger datos. No almacenar datos personales, exportaciones ni secretos en el repositorio.
**Conservación:** propuesta operativa: piloto de cuatro semanas; al terminar, revisar necesidad de cada dato. [Plazo de conservación y criterio legal definitivo, incluido respaldo y registros clínicos sujetos a obligaciones profesionales]. Eliminar o limitar datos según corresponda, sin prometer borrado cuando exista una obligación de conservación.
**Derechos:** acceso, rectificación, actualización, eliminación cuando proceda, oposición, portabilidad, suspensión y otros derechos aplicables; [canal y plazos legales]. Solicitar verificación de identidad proporcional. Posibilidad de reclamar ante la SPDP. Retirar consentimiento cuando sea la base aplicable, sin afectar licitud previa.
**Seguridad y límites:** permisos por vínculo, protección de escrituras, cifrado de exportaciones, controles de sesión; no existe garantía absoluta. No hay monitorización continua ni decisiones clínicas automáticas. Ante dolor nuevo, intenso o progresivo, interrumpir y consultar por el canal asistencial habitual.
**Contacto de incidentes:** [canal y responsable]. [Fecha, versión del aviso y procedimiento de actualización].

## 2. Registro de participación y consentimiento explícito (modelo, no habilitado)
Solo si, tras la revisión jurídica, el consentimiento es la base adecuada para estas finalidades:
- Confirmo que he recibido y comprendido el aviso versión [X], que he podido preguntar y que mi participación es voluntaria.
- Autorizo de manera específica el tratamiento necesario para el seguimiento del ejercicio descrito en el aviso.
- [Elección independiente, opcional y sin premarcar] Autorizo el registro de dolor, tolerancia y observaciones de salud para el seguimiento individual.
- [Elección independiente, opcional y sin premarcar] Acepto aportar retroalimentación de usabilidad, sin datos clínicos innecesarios.
- Conozco cómo ejercer mis derechos y retirar mi autorización, cuando corresponda.
Guardar versión exacta del texto, elecciones, identidad verificada, fecha/hora y evidencia de entrega al titular en un sistema privado autorizado; no en GitHub. No activar una modalidad de datos de salud sin una base jurídica válida y los controles correspondientes. El formulario no acredita por sí solo la licitud de transferencias.

## 3. Operación y seguridad
- Registro de actividades de tratamiento: finalidad, categorías, base jurídica, destinatarios, transferencias, conservación, controles, responsable. Evaluar riesgos e impacto, deber de registro, delegado si aplica, contratos, y requisitos de la nueva resolución sanitaria. Mantener evidencias privadas.
- Acceso individual, contraseñas únicas, MFA de administradores; evaluar MFA de usuarios y protección de contraseñas comprometidas; verificar configuración de Auth y revocación de sesiones. No compartir contraseñas ni reutilizar cuentas demo.
- Incidentes: detener exposición, conservar evidencia protegida, revocar acceso comprometido, evaluar impacto, documentar y notificar a autoridad/titular cuando corresponda dentro de los plazos aplicables. Mantener continuidad mediante atención fuera de la plataforma.
- Solicitud de derechos: registrar petición en canal privado, verificar identidad, localizar datos y respaldos, decidir de acuerdo con base y obligaciones legales, responder y conservar evidencia. La retirada del vínculo no equivale a borrar. No exigir que el titular use la aplicación para ejercer derechos.
- Si el vínculo se desactiva, se bloquean lecturas del profesional y nuevas escrituras por ambos; el deportista mantiene lectura de sus propios registros por API. La exportación automática actual requiere vínculo activo; entregar copia por procedimiento administrativo seguro cuando corresponda. La prueba no valida la experiencia de interfaz con vínculo inactivo ni la revocación del JWT.
- Recuperación: configurar SMTP propio con remitente verificado, confirmar URL exacta de recuperación, implementar flujo de cambio de contraseña sin revelar tokens, probar entrega, expiración, uso único, no enumeración, revocación y nuevo inicio de sesión con cuenta de prueba controlada. No añadir pacientes como miembros del equipo Supabase.
- Respaldo: exportación cifrada periódica por vínculo; además copia lógica de roles, esquema y datos usando CLI oficial. Custodiar en almacenamiento privado cifrado, fuera de GitHub. Mantener inventario separado de configuración, Auth, claves, proveedores, funciones y versiones. Restaurar exclusivamente en un destino aislado y repetir permisos, autenticación y pruebas de regresión. Propuesta inicial de objetivo de pérdida de datos: máximo 24 h; objetivo de recuperación: un día hábil, pendiente de comprobar viabilidad. Registrar pruebas y decidir retención de respaldos con revisión jurídica.

## 4. Evidencia de pruebas del 26/12/2026
- Alpha 0.7.1.1: usuario confirma descarga, verificación con frase correcta, rechazo de frase incorrecta y entrenamiento funcional.
- Reconstrucción lógica temporal desde una exportación nueva del servidor: 8 programas, 20 sesiones, 119 series y 1 sesión con feedback. Comparación exacta de campos exportados, restricciones de tabla y relaciones programa/sesión/series. Transacción revertida. No se descifró el archivo del usuario ni se restauraron usuarios, configuración o hash omitido.
- Retirada temporal del vínculo: lectura propia del deportista conservada, nuevas escrituras rechazadas, acceso y publicación del profesional rechazados y exportación desactivada. Transacción revertida, vínculo activo y 20 sesiones conservadas.
- Alpha 0.7.2: el administrador confirma entrega real del correo mediante SMTP, cambio de contraseña, autenticación con la nueva contraseña, rechazo de la contraseña anterior y rechazo de reutilización del código. La prueba de revocación efectiva de sesiones antiguas, expiración y configuración de producción sigue pendiente.
- Alpha 0.7.3: ejecución manual #6 (26/12/2026), repositorio privado dedicado vital-motion-backups, GitHub Actions run 52015439386, commit a0b73f256152b147cf49172d753a8031376d24b8. Validación TLS verify-full con CA fijada, extracción de roles/esquema/datos e historial de migraciones, cifrado AES-256 GPG, descifrado y hashes verificados, artefacto privado temporal, restauración SQL en instancia Supabase local efímera, conteos, referencias, RLS, restricciones del rol vm_write_executor, propiedad de funciones protegidas y limpieza del entorno aprobados según registros. Sin cambios en base activa. El historial de migraciones se exportó por separado, no se reaplicó. Los conteos estables no prueban una instantánea atómica ni igualdad de todos los campos; no se verificó inicio de sesión de usuarios restaurados, configuración SMTP/JWT o navegador en destino. La ejecución es manual y la retención es de 3 días: aún no se demuestra RPO 24h ni RTO operativo de producción. Descargar copia cifrada a custodia privada y conservar la frase por separado; no publicar artefactos ni credenciales.
- Pendiente: recuperación integral de configuración y Auth end-to-end, verificación de continuidad/retención de respaldos, derechos de rectificación y supresión con evidencia, revisión de privacidad, riesgos, contratos y transferencias, controles de autenticación restantes, activación autorizada de cuentas reales.

## 5. Criterios de liberación
No publicar el aviso como definitivo, recoger datos identificables ni habilitar Beta real hasta cerrar estos puntos. Mantener pruebas exclusivamente ficticias.
1. Identificar responsable y canal de derechos, aprobar base jurídica y aviso, conservación y acuerdos de proveedores/transferencias.
2. Completar registro de tratamiento y análisis de riesgos/evaluación de impacto aplicable, revisar requisitos de registro y delegado.
3. Configurar SMTP, recuperación y controles de acceso; probar de extremo a extremo.
4. Crear respaldo completo y restaurar en entorno aislado; comprobar roles y permisos.
5. Verificar procesos de derechos e incidentes y autorización voluntaria de participante.
6. Crear cuentas nuevas separadas de demo y publicar el programa de piloto solo tras aprobación.

Referencias oficiales:
- LOPDP: https://www.spdp.gob.ec/docs/normativa/lopdp/lopdp/
- Resolución SPDP-SPD-2026-0055-R, Registro Oficial de 18/12/2026: https://www.registroficial.gob.ec/segundo-suplemento-no-432/
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
