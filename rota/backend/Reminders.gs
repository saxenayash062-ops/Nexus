/**
 * Flat Rota Backend — Reminders module
 * ------------------------------------
 * Fires due chat reminders: bot message in group chat + email.
 * The reminder-fired row is the marker, so a reminder can never
 * fire twice even if runs overlap.
 */
function fireDueReminders_() {
  var msgs = chatReadAll_(), byId = {};
  msgs.forEach(function (m) {
    var p = m.payload;
    if (!p || !p.reminder || !p.reminder.id) return;
    var id = p.reminder.id;
    byId[id] = byId[id] || {};
    if (p.type === 'reminder') byId[id].data = p.reminder;
    if (p.type === 'reminder-cancel') byId[id].cancelled = true;
    if (p.type === 'reminder-fired') byId[id].fired = true;
  });
  var now = Date.now(), fired = 0;
  Object.keys(byId).forEach(function (id) {
    var r = byId[id];
    if (!r.data || r.cancelled || r.fired || r.data.at > now) return;
    chatAppend_(CONFIG.botName, { type: 'reminder-fired', text: '', reminder: { id: id } });
    chatAppend_(CONFIG.botName, {
      type: 'bot',
      text: 'Reminder time ho gaya sir 🔔 @' + r.data.who + ', ' + r.data.what + '. Der mat karna, main dekh raha hu 😄',
      mentions: [r.data.who], actions: []
    });
    sendEmail_(r.data.who, 'Flat rota: reminder — ' + r.data.what,
      'Hi ' + r.data.who + ',\n\nThis is your Flat Rota reminder: ' + r.data.what + '.');
    fired++;
  });
  if (fired) log_('info', 'Reminders', 'Fired ' + fired + ' reminder(s).');
  return fired;
}
