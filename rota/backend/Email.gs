/**
 * Flat Rota Backend — Email module
 * --------------------------------
 * All outgoing mail goes through here (GmailApp, free quota ~100/day
 * for consumer accounts — far above flat usage). Every send is logged.
 */
function emailFor_(person) {
  // Dashboard tab holds each person's email (labelled cells); blank = no mail.
  var rows = readAll_(CONFIG.tabs.dashboard);
  for (var i = 0; i < rows.length; i++) {
    for (var j = 0; j < rows[i].length; j++) {
      var v = String(rows[i][j] || '');
      if (v.indexOf(person) === 0 && v.indexOf('@') > 0) {
        var m = v.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
        if (m) return m[0];
      }
    }
  }
  return null;
}
function sendEmail_(person, subject, body) {
  var to = emailFor_(person);
  if (!to) { log_('info', 'Email', 'No email on file for ' + person + '; skipped: ' + subject); return false; }
  GmailApp.sendEmail(to, subject, body + '\n\nOpen Flat Rota: ' + CONFIG.appUrl);
  log_('info', 'Email', 'Sent to ' + person + ': ' + subject);
  return true;
}
