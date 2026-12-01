export function notificationCopy(notification: { title?: string; message?: string }) {
  if (/diagn[oó]stic/i.test(`${notification.title || ""} ${notification.message || ""}`)) {
    return { title: "Tu valoración de piel está lista", message: "Montse ha revisado tu expediente. Consulta sus recomendaciones." };
  }
  return { title: notification.title || "Aviso del centro", message: notification.message || "" };
}