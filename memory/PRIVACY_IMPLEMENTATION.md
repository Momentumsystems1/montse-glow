# Expedientes de piel: medidas implementadas y obligaciones del responsable

## Alcance y límites
Este documento describe el nuevo servicio opcional de foto guiada, calidad visual y documentación estética revisada por Montse. No es un diagnóstico, un producto sanitario, una certificación de cumplimiento RGPD/LOPDGDD ni una auditoría de toda la aplicación. No sustituye asesoramiento jurídico. Otros tratamientos existentes (reservas, pagos, asesoría por chat, diario, promociones, notificaciones) deben figurar también en el registro y avisos globales del centro; no se han migrado ni eliminado sus datos históricos.

## Medidas técnicas de este servicio
- Consentimiento expreso no premarcado, finalidad separada, aviso versionado y copia de la información presentada. Declaración de mayoría de 18 años y fotografía propia. Se puede reservar sin usar el servicio.
- No se sube ninguna foto antes del consentimiento. Revocación comprobada en servidor, después de llamadas externas y antes de publicar un informe. Cambio de información contractual obliga a obtener consentimiento actualizado para continuar.
- Calidad visual estimada (0–100) calculada como media de cuatro criterios 0–4 valorados por el modelo: iluminación, nitidez, encuadre y visibilidad. Umbral 75, rostro único, encuadre >=3 y todos >=2. No es porcentaje de certeza, diagnóstico, salud ni información clínica. No existe validación clínica de la rúbrica.
- Rechazo de imágenes no válidas y captura repetida obligatoria. Fotos rechazadas no se guardan en la app; el proveedor puede tener retenciones propias, que deben informarse.
- JPEG/PNG/WEBP limitados a 8 MB y 20 MP; decodificación real, corrección de orientación, reducción a 1600 px, eliminación EXIF/GPS y nombres originales antes del proveedor.
- Solo foto y cuestionario mínimo enviados al modelo: sin nombre, email ni identificadores de la cuenta; nueva sesión por llamada, `store=False` solicitado al proveedor. NO se afirma retención cero ni se garantiza desde código que los intermediarios no retengan datos.
- AES-GCM con clave distinta por foto en almacenamiento gestionado privado. Claves en registro privado MongoDB, nunca en respuestas de clientes. Las fotos no se duplican en el diario ni en `files`. No hay enlaces públicos ni tokens JWT en URL de las nuevas fotos.
- Lectura autenticada por propietaria o rol admin; auditoría de accesos. `Cache-Control: no-store` y `expo-image cachePolicy=none`. No se puede impedir una captura de pantalla hecha por una persona autorizada.
- Borrador visual: imperfecciones, rojeces, pigmentación/tono, líneas visibles, textura y brillos, siempre con limitaciones. No clasifica enfermedades, hidratación, firmeza, etnia o edad. Perfil cutáneo solo si Montse decide determinarlo.
- Clienta ve únicamente calidad y estado; solo texto revisado tras aprobación explícita del admin. Exportación por derecho de acceso puede contener borradores, identificados expresamente como no aprobados.
- Retención: captura no enviada 24h; captura e informe enviados 30d. Comprobación de vigencia en lecturas y limpieza periódica cada 5 min. Consentimiento 12 meses; auditoría identificable 90d. Plazos elegidos conservadoramente y sujetos a justificación/revisión jurídica.
- Retirada explícita elimina contenido personal activo, destruye la clave de foto y deja solo una marca sin contenido. La cola intenta sobrescribir el objeto con `erased`. Almacenamiento NO ofrece DELETE físico: no se promete borrado inmediato en backups/versiones/proveedores. El responsable debe verificar sus contratos y mecanismos de purga/retención de copias.
- No se borran bases ni colecciones. Limpieza mediante actualización acotada y anonimización de registros de este servicio. Retirada no afecta citas, compras ni datos de otros módulos.
- Exportación JSON, solicitud de derechos con respuesta en la app, confirmación antes de retirada y controles de acceso admin. Exportar es voluntario; compartir fuera de la app queda a elección de la usuaria. Solicitudes generales requieren actuación efectiva del centro; pulsar «responder» no ejecuta automáticamente derechos sobre otras colecciones.

## Activación: bloqueada hasta cumplimentar Panel > Privacidad
1. Identidad jurídica del responsable, contacto de privacidad y dirección; DPD solo si procede.
2. Contratos art. 28 con alojamiento, Emergent/integración, almacenamiento, OpenAI y subencargados; lista real de proveedores y medidas.
3. Países/localizaciones reales; transferencias internacionales, decisiones de adecuación o cláusulas/garantías y evaluación complementaria cuando proceda. No asumir residencia UE.
4. Retenciones efectivas de modelo, intermediario, logs, copias, cifrado y claves; procedimiento verificable de supresión. Confirmar opciones empresariales necesarias si se exige retención cero.
5. Registro de actividades y evaluación de riesgos; analizar EIPD por tecnología nueva, fotos y posibles datos de salud. Hacerla antes de activar si procede; no basta una casilla.
6. Revisión de aviso art. 13, consentimiento arts. 6/9 y plazos; información global de toda la app, condiciones comerciales y gestión de menores.
7. Procedimiento de derechos (mes natural, extensión motivada cuando proceda), verificación de identidad proporcional, atención al contacto informado y reclamación AEPD.
8. Acceso del personal mínimo, formación y deber de confidencialidad, revisiones de permisos, registro de accesos, copias seguras, gestión de incidentes y notificación a AEPD en 72h cuando proceda.
9. Verificar obligaciones de transparencia y clasificación del sistema automatizado aplicables; no presentar el servicio como diagnóstico médico validado.

La interfaz recoge confirmaciones documentadas del responsable, NO verifica jurídicamente sus respuestas. El servicio permanece desactivado con campos vacíos. No se rellenan identidades, contratos o garantías inventados.

## Fuentes oficiales de referencia
- RGPD arts. 5, 6, 9, 12–22, 25, 28, 30, 32–36 y 44–49: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- AEPD, gestión del riesgo y EIPD: https://www.aepd.es/guias/gestion-riesgo-y-evaluacion-impacto-en-tratamientos-datos-personales.pdf
- AEPD, adecuación al RGPD de tratamientos que incorporan IA: https://www.aepd.es/documento/adecuacion-rgpd-ia.pdf

## Verificación
Las pruebas deben aislar datos en una base efímera distinta, sin activar temporalmente privacidad en la base real ni borrar cuentas/registros existentes. Utilizar fotografía sintética de una persona ficticia y reales llamadas de calidad/informe. No certificar cobertura nativa sin prueba en dispositivo real.