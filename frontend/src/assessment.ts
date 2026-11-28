// La valoración de piel todavía no es un servicio específico configurado en la agenda.
// Por ello se solicita por el canal oficial del centro, sin simular una reserva confirmada.
const message = "Hola, acabo de completar la pre-evaluación orientativa de mi piel en Montse Glow. Me gustaría pedir una cita presencial de valoración profesional de la piel con Montse para confirmar mi tipo de piel y recibir indicaciones personalizadas. ¿Qué disponibilidad tenéis?";
export const SKIN_ASSESSMENT_REQUEST_URL = "https://wa.me/34696750212?text=" + encodeURIComponent(message);
