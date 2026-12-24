/**
 * Flat Rota Backend — Bot module (@flatrota)
 * ------------------------------------------
 * Autonomous bot replies when nobody has the app open. The in-app bot
 * answers instantly on the asker's phone; this module is the safety
 * net: it answers @flatrota questions that got NO bot reply within
 * 3 minutes, using the same live sheet data. Dedupe: a question is
 * answered at most once (BackendState marker per chat row), and never
 * if a bot message already follows it. Personality: Hinglish, funny,
 * family-friendly (Yash, 24 Dec 2026). Duty answers are read from the
 * Tracker tab at answer time — never hard-coded, never invented.
 */
var BOT_JOIN_LINES = [
  'Main tumhare messages padh raha tha, socha join kar lu taaki saare doubts clear kar du 😄',
  'Ruko ruko, duty ki baat ho rahi hai aur main na aau? Aisa kaise 😄',
  'FlatRota Bot hazir hai sir, duty ka pura hisaab lekar 📋'
];
function botScanChat_() {
  var msgs = chatReadAll_(), now = Date.now();
  var lastJoin = Number(stateGet_('bot-last-join') || 0);
  for (var i = 0; i < msgs.length; i++) {
    var m = msgs[i], p = m.payload;
    if (!p || p.type !== 'text' || m.name === CONFIG.botName) continue;
    var text = String(p.text || ''), lower = text.toLowerCase();
    var asked = lower.indexOf('@flatrota') >= 0;
    var dutyTopic = /(bathroom|grocer|menu|kitchen|swap|shift|away|duty|khana|saaf)/.test(lower);
    if (!asked && !dutyTopic) continue;
    // Wait 3 minutes so the in-app instant bot wins; skip if it replied.
    var sentMs = Date.parse(m.at.replace(' ', 'T') + ':00+05:30');
    if (isNaN(sentMs) || now - sentMs < 3 * 60 * 1000) continue;
    var answered = msgs.slice(i + 1).some(function (n) { return n.name === CONFIG.botName; });
    if (answered) continue;
    var sig = 'bot-answered-row:' + m.row;
    if (stateGet_(sig)) continue;
    if (!asked && now - lastJoin < CONFIG.botJoinCooldownMinutes * 60 * 1000) continue;
    stateSet_(sig, nowIST_());
    if (!asked) stateSet_('bot-last-join', String(now));
    var answer = botAnswer_(lower);
    var prefix = asked ? '' : BOT_JOIN_LINES[m.row % BOT_JOIN_LINES.length] + '\n';
    chatAppend_(CONFIG.botName, { type: 'bot', text: prefix + answer, mentions: [], actions: [] });
    log_('info', 'Bot', 'Replied to chat row ' + m.row + (asked ? ' (@flatrota)' : ' (joined)'));
  }
}
function botAnswer_(lower) {
  var week = currentWeek_();
  if (!week) return 'Sir, abhi data load nahi ho raha 😅 Ek minute baad phir puchna, main sahi jawab dunga.';
  if (lower.indexOf('bathroom') >= 0)
    return 'Bathroom duty ' + week.bathroomPerson + ' ki hai, Sunday ' + week.bathroomDate + ' ko. Status: ' + week.bathroomStatus + ' 🚿';
  if (lower.indexOf('grocer') >= 0)
    return 'Groceries ' + week.groceriesPerson + ' order karega/karegi, Sunday ' + week.groceriesDate + ' tak. Status: ' + week.groceriesStatus + ' 🛒';
  if (lower.indexOf('menu') >= 0 || lower.indexOf('khana') >= 0)
    return week.menuText ? ('Is hafte ka menu: ' + week.menuText + ' 🍽️')
      : 'Is hafte ka menu abhi add nahi hua sir 😅 ' + week.groceriesPerson + ' ko bolna padega.';
  if (lower.indexOf('kitchen') >= 0)
    return 'Kitchen organise monthly hota hai. Is mahine ki duty ' + week.kitchenPerson + ' ki hai 🧹';
  return 'Samajh gaya sir 😄 Main duty, menu, groceries, swap aur reminders me help kar sakta hu. App me @flatrota likh kar pucho, turant jawab milega.';
}
