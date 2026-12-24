/**
 * Flat Rota Backend — Chat module
 * -------------------------------
 * Appends chat payloads to the Chat tab and reads them back.
 * Payload types: text, sticker, gif, photo, video, file, voice,
 * reaction, bot, reminder, reminder-cancel, reminder-fired.
 */
function chatAppend_(name, payload) {
  appendRow_(CONFIG.tabs.chat, [nowIST_(), name, JSON.stringify(payload)]);
}
function chatReadAll_() {
  var rows = readAll_(CONFIG.tabs.chat), out = [];
  for (var i = 1; i < rows.length; i++) {
    var payload = null;
    try { payload = JSON.parse(rows[i][2]); } catch (e) { payload = { type: 'text', text: String(rows[i][2] || '') }; }
    out.push({ at: String(rows[i][0]), name: String(rows[i][1]), payload: payload, row: i + 1 });
  }
  return out;
}
