/**
 * Flat Rota Backend — Approvals module
 * ------------------------------------
 * Swap/shift requests live in Admin setting "swap_request" (JSON).
 * The affected person approves/rejects in the app popup; this module
 * only expires requests whose duty date has passed, with a bot note.
 * Nothing here ever changes a duty without that approval.
 */
function adminSetting_(key) {
  var rows = readAll_(CONFIG.tabs.admin);
  for (var i = 1; i < rows.length; i++) if (rows[i][0] === key) return rows[i][1];
  return null;
}
function adminSet_(key, value) {
  var sh = tab_(CONFIG.tabs.admin), rows = readAll_(CONFIG.tabs.admin);
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === key) { sh.getRange(i + 1, 2).setValue(value); return; }
  }
  sh.appendRow([key, value]);
}
function expireSwapRequests_() {
  var raw = adminSetting_('swap_request');
  if (!raw) return;
  var req; try { req = JSON.parse(raw); } catch (e) { return; }
  if (!req || !req.date) return;
  var today = Utilities.formatDate(new Date(), CONFIG.timezone, 'yyyy-MM-dd');
  if (req.date >= today) return;
  var sig = 'swap-expired:' + req.from + ':' + req.to + ':' + req.task + ':' + req.date;
  if (stateGet_(sig)) return;
  stateSet_(sig, nowIST_());
  adminSet_('swap_request', '');
  chatAppend_(CONFIG.botName, {
    type: 'bot',
    text: 'Swap request expire ho gaya ⏰ @' + req.from + ' ki ' + req.task + ' duty (' + (req.dateLabel || req.date) + ') ka time nikal gaya, isliye kuch change nahi hua.',
    mentions: [req.from], actions: []
  });
  log_('info', 'Approvals', 'Expired swap request ' + sig);
}
