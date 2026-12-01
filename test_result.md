#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================
user_problem_statement: "App Montse Jiménez Estética: citas inteligentes aprobadas por el centro, asesora IA con foto revisada por admin, tienda (recoger/pago tarjeta), fidelización, panel admin. v2: rediseño tipo ISDIN con welcome, onboarding + diagnóstico de piel, reserva con calendario mensual y espacio personal Mi piel."

backend:
  - task: "Auth + perfil de piel (register/login/me con skin_type, concerns, goals)"
    implemented: true
    working: "NA"
    file: "backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
  - task: "Citas: slots, slots/suggest, slots/month, crear, reschedule, cancel, admin approve"
    implemented: true
    working: "NA"
    file: "backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
  - task: "Mi piel: /mi-piel, /routine/toggle, /diary, /advice/read"
    implemented: true
    working: "NA"
    file: "backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
  - task: "Asesora IA con aprobación admin (cliente no ve borrador hasta aprobar)"
    implemented: true
    working: "NA"
    file: "backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
  - task: "Fidelidad, promociones, pedidos (pickup + Stripe checkout session)"
    implemented: true
    working: "NA"
    file: "backend/server.py"
    stuck_count: 0
    priority: "medium"
    needs_retesting: true

frontend:
  - task: "Welcome + onboarding + diagnóstico + registro/login"
    implemented: true
    working: "NA"
    file: "frontend/app/welcome.tsx, onboarding.tsx, diagnostico.tsx, register.tsx, login.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
  - task: "Reserva en 3 pasos con calendario mensual + Mis citas (cambiar/cancelar/repetir)"
    implemented: true
    working: "NA"
    file: "frontend/app/reservar.tsx, (tabs)/citas.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
  - task: "Tab Mi piel (rutina, diario, consejos, club) + Home + Tienda/carrito + Admin"
    implemented: true
    working: "NA"
    file: "frontend/app/(tabs)/mi-piel.tsx, index.tsx, tienda.tsx, admin.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true

test_plan:
  current_focus: ["Final presentation demo: contrasted brand header, two welcome sections, Ona guide, four membership cards", "Guest catalogue, supplied campaign assets, product gallery and cart", "Accept agreement opens local photo without uploads", "Raquel booking persistence and demo legal text"]
  test_all: false

agent_communication:
  - agent: "main"
    message: "FINAL approved task is client-feedback DEMO, not production certification. Visual rewrite with provided assets, burgundy header user/alerts/cart, welcome centre + shop, guest /tienda-publica, contextual Ona options, metal/plastic membership with /club-tarjetas read-only preview, legal demo /condiciones. Main screenshot verified welcome/catalogue/login/home/tools/Ona/card collection. Need concise UI regression at390 and320. Do not create bookings/orders/users, run payments, model calls, upload photos, modify privacy config or erase records. Saved credentials only. Verify local photo picker after checkboxes; should send NO /skin/consents or /skin/captures until explicit quality request. Verify product gallery/campaign pagination/add/remove cart local only, legal labels, private data guards via read-only API if helpful, Raquel params. Full earlier image model workflow deliberately not claimed verified; current legal config stays false. Source lint clean, 5 pre-existing type errors src/api token/admin refetch remain documented."
  - agent: "main"
    message: "ACTIVE TASK changed: warm brand palette not ice blue; implement non-diagnostic guided skin photo documentation. Quality threshold mandatory, real OpenAI vision and encrypted managed object storage. Backend skin_models/files/privacy/review new. Consent adult own-photo flags before upload, low-quality no persistence, 24h drafts/30d submitted, owner/admin photos no JWT URL, client no draft until personal admin approval. User asked all data protection; legal prerequisites incomplete, service must remain disabled in actual database. See memory/PRIVACY_IMPLEMENTATION.md. Test in a SEPARATE ephemeral DB_NAME (do not change .env or real DB). Use actual backend and model, synthetic fixture URL in testing request. Can launch isolated backend and proxy browser API routes to it (not stub responses) to test full UI. No real client photos, no global legal-setting temporary activation on real DB, no drops/hard deletion of real data. Use saved credentials/read-only copies in isolated DB. Capture steps/quality/errors/admin review and rights, test access isolation and deletion/retention, then leave production setting ready=false. Existing 5 TS issues are recorded; new code lints pass."
  - agent: "main"
    message: "Nov 28 visual refresh: user requested sophisticated contrast and technical modern buttons/containers, explicitly chose Hielo, azul y champagne and muy moderno. Implemented global palette, compact radii, technical vector background, crisp card borders, blue/champagne buttons, focus inputs, rectangular tab dock, selected staff, segmented stats, calendar and shop controls. Background extended across client routes and admin theme. Preserve member material and Ona states. Lints passed. Initial screenshots confirmed client home/booking load; nested role=button warning introduced in shared PressableScale was removed. Test client tabs, Raquel continuity, card flips/CTAs, shop/cart, Ona sheet, admin tabs and small-mobile overflow. No backend changes. Use saved test credentials. Known pre-existing TS errors in src/api.ts token type and admin RefreshControl callbacks are outside this visual task; shared theme type errors were repaired. Needs visual regression testing, no real orders/payments or messages."
  - agent: "main"
    message: "v2 rediseño completo implementado. Credenciales en /app/memory/test_credentials.md. Probar backend y frontend end-to-end."
  - agent: "main"
    message: "v3 añadido (backend/extras.py): escáner de productos + fichas de ingredientes, pre-diagnóstico de piel con validación admin, visitas multi-tratamiento, lista de espera, plan, .ics, trayecto con incidencias SCT, notificaciones. Backend v2 ya pasó 23/23 pytest. Frontend v2 y v3 sin probar por testing agent todavía."
  - agent: "main"
    message: "v5: backend/admin_extras.py (clientas, profesional, servicios, ficha, productos, horario, revisión de escaneos) + rediseño visual completo (fx.tsx, barra flotante, Aurora). Probar panel admin nuevo y flujos de clienta tras el rediseño."
