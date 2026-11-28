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
