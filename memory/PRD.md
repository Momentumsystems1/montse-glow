# Montse Jiménez Estética — PRD

## Problema original
App móvil (Expo + FastAPI + MongoDB) para el centro Montse Jiménez Estética: gestor de citas inteligente que optimiza la agenda, fidelización (promos, consejos, cuidado personalizado, puntos, regalo de cumpleaños) y venta de la línea propia de cosmética. Aspecto premium tipo ISDIN.

## Decisiones de la usuaria
- Asesora IA con foto + chat; la administradora SIEMPRE aprueba o edita la respuesta antes de que la vea la clienta.
- Productos: reservar y recoger en el centro, o pago con tarjeta (Stripe Checkout).
- Citas: el centro las aprueba.
- Fidelización: puntos por citas/compras, promos y cupones, regalo de cumpleaños, promos sugeridas por IA que la admin publica.
- Panel de administración dentro de la app.
- Rediseño (nov 2026): estilo ISDIN, welcome a pantalla completa con imagen + logo de la marca, onboarding (3 slides + diagnóstico de piel), reserva con calendario mensual + mejores huecos, espacio personal "Mi piel" (consejos aprobados, rutina mañana/noche, diario con fotos, club).

## Arquitectura
- backend/server.py: auth JWT (bcrypt), catálogo, motor de huecos (score por encaje), citas (crear/cambiar/cancelar), asesora IA (gpt-5.4 vía Emergent key, revisión admin), Mi piel (/mi-piel, /routine/toggle, /diary, /advice/read), fidelidad, pedidos + Stripe, admin, object storage (/files privado, /media público).
- backend/scripts/generate_media.py: genera imágenes de producto/onboarding (Nano Banana) y las guarda en object storage.
- frontend/app: welcome, onboarding, diagnostico, login, register, (tabs)/{index,citas,mi-piel,tienda}, reservar, asesora, producto/[id], carrito, cuenta, diario-nuevo, admin.
- Diseño: tema blanco/carbón/oro, Cormorant Garamond + DM Sans, src/theme.ts, src/brand.ts.

## Implementado
- v1: backend completo, auth, citas, asesora IA con aprobación, tienda, carrito, Stripe checkout (sesión creada OK), fidelidad, panel admin.
- v2 (27 nov 2026): rediseño completo, welcome con imagen y logo de la marca, onboarding, diagnóstico de piel, home nuevo, reserva en 3 pasos con calendario mensual + mañana/tarde + recomendados, cambiar/repetir cita, tab "Mi piel" (rutina con racha, diario con fotos, consejos verificados con aviso de nuevos, club), pantalla Mi cuenta, fotos de producto generadas con IA (sustituibles).

- v3 (27 nov 2026):
  - Escáner de productos (/escaner): foto de la lista INCI (IA con visión) o código de barras (Open Beauty Facts); veredicto por ingrediente según el perfil de piel; ficha de cada ingrediente (/ingrediente) con qué es, para qué sirve, precauciones y contraindicaciones (generada con IA y cacheada).
  - Pre-diagnóstico de piel (/analisis): cámara guiada con ajustes fijos (frontal, sin flash, sin zoom, sin filtros) + cuestionario; resultado (/prediagnostico) siempre marcado "pendiente de revisión por Montse" hasta que la admin lo valida (pestaña Diagnósticos del panel). user.skin_validated.
  - Citas avanzadas: varios tratamientos en una visita (/visit/*), lista de espera con aviso al liberarse hueco, plan de tratamiento recurrente (/plan), añadir al calendario (expo-calendar / .ics).
  - Trayecto (/trayecto): origen (dirección guardada o GPS) + medio de transporte → hora de salida, incidencias en ruta en tiempo real (Servei Català de Trànsit), ruta OSRM/OpenStreetMap; TomTom (tráfico en directo) se activa solo al añadir TOMTOM_API_KEY. Transporte público = estimación por distancia + enlace a Google Maps.
  - Avisos: colección notifications (banner en Home) + push Emergent (register-push, send_push); bucle cada 5 min para "hora de salir" e incidencias. Push real solo en app publicada; Android necesita google-services.json (pendiente de la usuaria).
- backend/extras.py contiene todo lo de v3.

## Backlog
- P0: la usuaria debe aportar google-services.json (Firebase) y, opcional, TOMTOM_API_KEY.
- P1: INCI reales de la línea Montse Jiménez en cada ficha de producto (ahora el escáner no cubre el catálogo propio sin etiqueta).
- P1: verificar pago Stripe completo + webhook en producción.
- P1: fotos reales de producto y del equipo subidas por la admin desde el panel.
- P2: recordatorios de cita, lista de espera para huecos cancelados, comparador antes/después en el diario, edición de datos personales.
- P2: dividir server.py en routers.

## v4 (28 nov 2026)
- Sin la palabra "IA" en la app; logo sin "Micropigmentació" (hero servido desde /api/media/hero.jpg).
- Ona: mascota-asistente (src/components/ona.tsx, hecha con Views + reanimated): ojos grandes que siguen el dedo/cursor, boca, salta y sonríe con la boca abierta al tocarla. En Inicio (src/components/ona-helper.tsx) abre un panel: Reservar cita / Tengo una duda. Chat /asesora = Ona; respuestas visibles al momento como PROVISIONAL hasta que Montse aprueba (status provisional → approved).
- Inspirado en SkinSort: puntuación 0-100 por producto, pros/contras, "cuándo no es recomendable" por ingrediente, Mi neceser (/neceser), conflictos en la rutina, comparador (/comparar), alternativa de la línea propia.
- Inspirado en Santé Clinics: catálogo de tratamientos (/tratamientos) con ficha (/tratamiento/[id]).
- Pendiente: pasada completa del testing agent sobre el frontend (v2-v4); backend 41/41 pytest.

## v5 (nov 2026) — Panel completo + rediseño «Cristal luminoso»
- Panel admin (`/admin`): pestañas nuevas **Clientas** (lista con buscador, ficha con historial de citas/pedidos/puntos, piel, asignación manual de profesional, revisión de productos analizados por Ona) y **Centro** (tratamientos: crear/editar/ocultar + aprobar ficha de Ona; productos: crear/editar/stock/destacado; horario de apertura que usa el motor de huecos). Backend en `backend/admin_extras.py`.
- Rediseño visual: tokens nuevos en `src/theme.ts` (`glassCard`, `TAB_SPACE`), efectos en `src/components/fx.tsx` (Aurora en movimiento, HeroCard con brillo, Rise escalonado, Counter, Progress, Celebration de partículas, Glass), barra inferior flotante de cristal con indicador animado y Ona con halo.
- Pendiente: probar pago Stripe completo/webhook; push solo en build nativa; TomTom sin clave (usa datos abiertos); foto propia para productos/tratamientos nuevos (usan imagen por defecto).

## v6 (nov 2026) — Agenda nueva, promos con foto, espacio privado, estilo del anuncio
- Agenda admin: calendario por esteticista (libres / por aprobar / confirmadas), hoja de cita con «No me va bien · buscar otra opción» (`POST /api/admin/agenda/alternatives/{id}` prioriza ingresos, `POST /api/admin/agenda/apply`).
- Promos: foto (`POST /api/admin/promo-photo/{id}`) y audiencia privada (`client_ids`). Espacio privado de clienta: protocolos + tratamientos + promos privadas (`/api/admin/clients/{id}/protocols`, `/api/my-space`, pestaña «Mi espacio» en Mi piel).
- Estilo: paleta del anuncio (oro, granate, rosa, crema) sobre fondo claro con degradados; Ona = diamante geométrico estático con destellos que recorren las aristas (más rápidos y rosados al tocar); iconos Phosphor; fotos Unsplash (`STOCK` en brand.ts) y fotos reales del centro.
- Tarjeta de socia realista por nivel (`member-card.tsx`). Documento para la clienta: `/app/docs/Guia_App_Montse_Jimenez.md`.
- Pendiente: Stripe end-to-end, push solo en build nativa, TomTom sin clave, borrar datos de prueba, republicar.

## Nov 2026 — iteración bienvenida/tarjetas/Ona/trayecto
- Welcome: intro en blanco con "MONTSE JIMÉNEZ" que sube y da paso a la imagen de marca; diamante con brillos en bucle corto; lema único "Estética a otro nivel".
- Tarjeta de socia estática (material plástico + brillo al abrir) que gira 180° y muestra puntos, tratamientos y promociones. Contenedores de funciones giran al tocar (FlipCard).
- Selector de las 3 esteticistas arriba en Inicio. Calendario mensual tipo Google en Citas (month-agenda.tsx).
- Ona con estados de color (dorado / azul / magenta-rojo) según expresión.
- Producto: componentes con veredicto según tipo de piel (GET /api/products/{id}/ingredients) y aviso de desaconsejado.
- Trayecto: geocodificación prioriza Barcelona cuando la dirección no indica ciudad (antes "Paseo de Gracia" resolvía en Salamanca → 884 km).
- Pendiente: 12 errores TypeScript antiguos (tipos de theme.ts / FlatList), no afectan a la ejecución.
- Ona con estados en la conversación (asesora.tsx → mood): listen (turquesa, ondas hacia dentro al escribir), think (violeta, remolino mientras se envía), alive (magenta, late como una voz 3,5 s al responder). Capas de color con fundido en ona.tsx.
- Profesional elegida persistente (src/chosen-staff.ts): si la clienta elige esteticista en Inicio, /reservar no vuelve a preguntar "¿Con quién?" (fila "Con X · Cambiar"), también entrando desde el catálogo de tratamientos. Solo pregunta si esa profesional no hace el tratamiento.
- Compactación global: spacing/radius reducidos en theme.ts, tarjeta de socia más baja, fotos y contenedores más pequeños en Inicio, Citas, Mi piel, Tienda, Tratamientos, Reservar, fichas de producto y tratamiento, calendarios.

## Nov 2026 — acabado técnico hielo, azul y champagne
- Petición: fondo más sofisticado y con contraste; todos los botones y contenedores mucho más técnicos y modernos. Elección explícita: «Hielo, azul y champagne», «tiene que verse muy moderno».
- Paleta global azul profundo/hielo con acentos champagne, superficies blancas definidas, radios 6/9/12, sombras de dos niveles, botones rectangulares satinados, estados seleccionados claros e inputs con foco visible.
- Nuevo `src/components/technical-background.tsx`: fondo vectorial ligero con planos satinados, diagonales finas y detalles champagne; compartido por Aurora en pestañas/panel y por las pantallas secundarias. Sin imágenes nuevas ni dependencias.
- Inicio: selector de profesional azul, métricas en una superficie segmentada, accesos y tarjetas más técnicos. Barra inferior rectangular con Ona centrada. Calendarios, reserva, tienda, fichas y herramientas usan el mismo lenguaje.
- Conservados materiales y giro de tarjeta de socia, estados de Ona, avisos de revisión por Montse, profesional seleccionada, datos y lógica de negocio. Backend sin cambios.
- Tipado del tema adaptado a la versión instalada de React Native, refresco de pestañas tipado correctamente. Persisten errores TypeScript previos en token de src/api.ts y RefreshControl de componentes admin, fuera del rediseño.
- Iteración hielo/azul sustituida por la siguiente petición de la usuaria.

## Petición activa — foto guiada, expediente privado y privacidad
- Usuaria cambia dirección visual: basarse en su foto de bienvenida, estilo más limpio y organizado. Paleta actual marfil/champagne/bronce/burdeos; fondo tranquilo, secciones separadas en Inicio. Referencias Lancôme solo como inspiración, no se copian marcas ni se afirma tecnología/validación clínica.
- Solicita muy buena experiencia de foto: porcentaje de calidad útil estimada, instrucciones de iluminación/enfoque, actividad real durante procesamiento, observaciones visibles solo para Montse (granos/rojeces/manchas/líneas, no diagnósticos).
- Decisión explícita: repetir la foto hasta que sea suficiente antes del envío. Añadir protección de datos exigida.
- Nuevos módulos backend: `skin_models.py`, `skin_files.py`, `skin_privacy.py`, `skin_review.py`; sustituyen antiguos endpoints de prediagnóstico en extras. Usan integración OpenAI existente gpt-5.4 y almacenamiento gestionado real; ninguna respuesta simulada de producto.
- Calidad: 4 criterios 0–4, media en %, umbral75 y condiciones de rostro/encuadre. No certeza clínica. Fotos rechazadas no almacenadas; aceptadas cifradas AES-GCM con llave individual, metadatos EXIF eliminados, accesos privados y no-cache.
- Consentimiento previo y adulto/foto propia, informe no visible para clienta hasta texto escrito y aprobado personalmente por admin, recuperación de generación fallida. Sin copiar fotos al diario ni usar nombre/email en modelo.
- Privacidad: `/privacidad`, export JSON, retirada y eliminación de contenido/llave, solicitudes de derechos; panel admin Privacidad con información jurídica pendiente. Retención24h captura no enviada/30d expediente, consentimiento12mo, auditoría90d.
- Almacenamiento no tiene API de borrado físico: eliminación activa de llave + sobrescritura en cola. No prometer borrado de todas las copias ni cumplimiento RGPD certificado. Requisitos extratécnicos en `memory/PRIVACY_IMPLEMENTATION.md`.
- Servicio de fotos BLOQUEADO por defecto hasta que responsable complete identidad, contacto, transferencias, conservación proveedores y confirme contratos/riesgos/aviso. No inventar datos legales ni activar temporalmente en base real para pruebas.
- Frontend: `analisis.tsx` paso permiso/foto/cuestionario; `prediagnostico.tsx` progreso real/pendiente/validado; `components/skin` calidad/consentimiento/cuestionario/foto privada; admin `diagnosticos.tsx` nuevo expediente de evidencias; admin `privacy.tsx`; controles y paleta compartidos.
- P0: ejecutar pruebas aisladas backend real/modelo/almacenamiento y navegación móvil; corregir fallos. P1: responsable completa y revisa datos legales y contratos antes de activar. P2: validación en dispositivos nativos y revisión jurídica completa de los otros módulos históricos.
- TypeScript: nuevos archivos sin errores tras correcciones. Persisten errores previos en src/api.ts getToken y RefreshControl de clientes/orders/promos; no afirmar typecheck global limpio.

## Petición más reciente — campañas de producto de alta calidad
- Usuaria aporta referencias de escenas cosméticas y catálogo Lancôme y pide esa experiencia para productos de Montse. Elección explícita: «Un ambiente por producto».
- Seis nuevas imágenes de campaña generadas a partir de los packshots existentes, sin marcas ajenas ni claims nuevos: sérum ámbar, crema hialurónica cristal, antimanchas azul, limpiador botánico, contorno rosa y aceite terracota.
- Guardadas en almacenamiento gestionado vía `backend/scripts/publish_product_campaign.py`, rutas públicas `/api/media/campaign-v1-{serum,hyaluronic,tone,cleanser,eye,oil}.jpg`. Script idempotente solo añade nuevos assets; no modifica originales, precios, stock ni datos personales.
- Tienda: carrusel editorial navegable, contador/avance, catálogo limpio de dos columnas, imagen original, nombre/formato/precio reales y CTA alineado. Sin reseñas, descuentos ni sellos inventados.
- Fichas: galería Campaña/Producto, imagen ampliada, descripción/componentes existentes, CTA de bolsa fijo y control de cantidad/stock. Inicio usa escenas en escaparate.
- Nuevos archivos `src/product-art.ts`, `components/shop/{product-photo,campaign-deck,catalog-card,product-gallery}.tsx`; `cart.tsx` limita cantidad a stock real y10.
- Comprobación inicial: carga de escenas y cambio de carrusel correctos. Un selector de prueba falló buscando el texto hijo «02», pero captura mostró posición02 y producto cambiado. Salto de línea literal corregido. Lint limpio. P0 pendiente: pruebas de catálogo/galería/bolsa responsive y flujo de piel/privacidad en base aislada.

## Corrección prioritaria solicitada por la usuaria
- «al aceptar acuerdo de privacidad ya puede hacer la foto»: eliminado bloqueo administrativo antes de captura. Se muestran siempre las dos casillas; al aceptarlas, «Aceptar y hacer mi foto» abre cámara/permiso inmediatamente, sin solicitud de consentimiento al servidor ni subida automática.
- Captura local separada del envío: consentimiento servidor y comprobación de información jurídica solo al pulsar «Comprobar calidad». Si faltan datos legales, la foto no sale del dispositivo. No fingir que esos datos se han completado.
- Usuaria pide limitar el trabajo y evitar ampliaciones. Prioridad actual: verificar esta corrección puntual; no generar más imágenes ni nuevas funcionalidades.
- Corrección verificada en preview: botón deshabilitado antes de aceptar; ambas casillas habilitan captura; pulsar abre el selector/cámara y muestra la imagen local; comprobadas cero peticiones a /skin/consents y /skin/captures durante captura. Lint de archivos corregidos limpio. Prueba de integración completa de productos y expedientes sigue pendiente; no afirmar que está validada.

## Última versión autorizada — demo de presentación (diciembre 2026)
- La usuaria aclara que es una demo para comentarios. Autoriza ejecutar propuesta visual anterior y textos legales marcados TEXTO DEMO, condicionada a propiedad/exportación del código. Documentación oficial https://help.emergent.sh/your-data-ownership (3.4: propiedad del código generado) y exportación confirman salida de código; cesión a Montse se instrumenta en contrato y no altera licencias/dependencias de terceros. No afirmar cesión ya firmada ni funcionamiento sin servicios externos.
- Nueva cabecera burdeos en bienvenida y pestañas: emblema aportado, firma, usuario, avisos y bolsa. Ruta `/avisos` funcional con listado y marcado de leídos. Mensajes antiguos de diagnóstico se presentan como valoración estética sin reescribir datos históricos.
- Welcome editorial con dos secciones diferenciadas: centro en Barcelona -> tratamientos, tienda inteligente -> catálogo público `/tienda-publica`. Acceso a cuenta, onboarding, Ona y condiciones demo.
- Panel de herramientas sustituido por cuatro acciones sobrias sobre fondo champagne, sin duplicar carruseles ni obligar a girar tarjetas para navegar. Más separación de secciones; sin opacidad de desplazamiento que perjudique contraste. Confeti solo si hay incremento respecto de una visita previa, no primera entrada.
- Ona se presenta como asistente digital aprendiz de Montse: guía contextual de reserva, catálogo, expediente o club, explicación y enlace a la función, salida libre. Permanece centrada en navegación.
- Tarjetas Marfil/Plata/Oro/Platino rediseñadas con material satinado/cepillado, grabado, jerarquía editorial, brillo de entrada único y giro conservado. `/club-tarjetas` permite revisar los cuatro acabados sin modificar nivel ni puntos reales.
- Emblema y 4 imágenes nuevas de usuaria publicadas explícitamente para usarse en app; `src/brand-assets.ts` contiene solo URLs públicas estables. No se ha publicado el presupuesto PDF ni fotografías personales. Las cuatro escenas se asocian a sus productos conservando precios y originales.
- `/condiciones`, `src/demo-legal.ts`: datos jurídicos y correos .example claramente demo, condiciones de uso/comercio pendientes, cláusula de cesión código y base acuerdo de encargo sin fingir firma ni adecuación legal. Privacidad muestra placeholders cuando falta configuración. Captura local al aceptar permanece disponible; tratamiento real sigue condicionado a datos legales completos.
- Verificación principal: screenshots 390x844 de welcome, tienda pública, Inicio/header, herramientas, guía de Ona y tarjetas correctos. Lint limpio; los 5 errores TS antiguos permanecen fuera de esta tarea. P0: prueba final acotada frontend/reserva/bolsa/captura local sin pagos, LLM ni datos reales nuevos. P1: feedback clienta; validación nativa/contratos/datos legales antes de uso real.

## Dic 2026 · Welcome, onboarding y tratamientos
- Welcome con emblema de cristal animado (destellos y barrido de luz) y elección Centro / Tienda.
- Onboarding por recorrido (centro|tienda) + Ona + paso legal (condiciones, privacidad y +18 obligatorios; marketing opcional).
- POST /api/auth/register exige accepted_terms, accepted_privacy y adult_confirmed; guarda legal_consents con versión y fecha.
- /tratamientos al estilo editorial: filtro por necesidad, pestañas por zona, cuadrícula de 2 columnas con botón Reservar.
- Consentimiento de piel inmediato: un solo botón «Acepto y hago mi foto» registra el consentimiento (POST /api/skin/consents) y abre la cámara. Privacidad con valores demo activos por defecto (ready=true).
- Welcome v3: foto del emblema a pantalla completa con luz viva (LivingEmblem: destellos sobre vértices, ondas en el reflejo, barrido, zoom lento y paralaje por inclinación con expo-sensors en móvil). Solo 2 botones: Centro de estética / Tienda inteligente.
- Onboarding común (Montse, tienda, Ona, acuerdos). Saltar -> /descubre (tratamientos, tienda y trayectoria de Montse, 35 años) con Crear mi espacio (-> paso legal) y Entrar.
- Informe preliminar de piel para la clienta (pending_review): sello "pendiente de Montse", foto, calidad, zonas, 6 observaciones con nivel visual (leve/moderado/marcado), barras de calidad, línea de tiempo y límites. Durante la generación: escaneo animado sobre su foto + pasos. Backend: Observation.level, VisualReport.client_summary/zones_reviewed; client_report expone "preliminary" (sin preguntas internas para Montse).
- Identidad: bundle/package com.montsejimenez.estetica, scheme montsejimenez (slug "frontend" se mantiene por el enlace del proyecto de builds), icono/splash/favicon con el emblema.
- Marca del desarrollador: Momentum Systems (bundle com.momentumsystems.montsejimenez, créditos en Descubre y Cuenta, textos legales como encargado/proveedor). Sin menciones a Emergent en la app.
- Sistema de medidas: rejilla 4/8 (spacing md12 lg16), radios 4/8/12, escala tipográfica 11-28 aplicada a toda la app; Display ajusta al paso más cercano (máx. 28). Fotos con caras sin texto encima (tratamientos a pantalla completa 1:1, categorías de inicio y Descubre con texto debajo).

## Dic 2026
- Welcome: imagen 'Anuncio dorado' a pantalla completa (src/brand-assets WELCOME_HERO), sin texto superpuesto ni destellos; botones abajo sobre la seda.
