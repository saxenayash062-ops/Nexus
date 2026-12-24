/**
 * Flat Rota Backend — Email module (removed)
 * -------------------------------------------
 * Yash removed email as an alert channel on 24 Dec 2026.
 * This file is intentionally a no-op so old setup instructions or
 * pasted projects cannot send reminder/duty/swap/mention email.
 * Alerts are push notification + in-app/bot message + badge only.
 */
function sendEmail_(person, subject, body) {
  log_('info', 'Email', 'Email channel removed; skipped for ' + person + ': ' + subject);
  return false;
}
