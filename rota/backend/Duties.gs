/**
 * Flat Rota Backend — Duties module
 * ---------------------------------
 * Reads the current week from the Tracker tab. The website computes
 * effective persons (away-makeup queue) for display; the backend
 * reads the same Tracker rows so answers match the sheet.
 * Tracker columns (labelled in ARCHITECTURE.md):
 *   A Week Monday | B Bathroom person | C Bathroom status |
 *   D Groceries person | E Groceries status | F Menu Mon..Sat (JSON or text) |
 *   G Kitchen person
 * NOTE: verify column order against the live Tracker tab during
 * cutover testing before retiring the Muse processor.
 */
function currentWeek_() {
  var rows = readAll_(CONFIG.tabs.tracker);
  if (rows.length < 2) return null;
  var today = new Date();
  var monday = new Date(today); monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  var mondayStr = Utilities.formatDate(monday, CONFIG.timezone, 'yyyy-MM-dd');
  for (var i = 1; i < rows.length; i++) {
    var cell = rows[i][0] instanceof Date
      ? Utilities.formatDate(rows[i][0], CONFIG.timezone, 'yyyy-MM-dd')
      : String(rows[i][0]).slice(0, 10);
    if (cell !== mondayStr) continue;
    var sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    var sunLabel = Utilities.formatDate(sunday, CONFIG.timezone, 'd MMM');
    return {
      monday: mondayStr,
      bathroomPerson: String(rows[i][1] || ''), bathroomStatus: String(rows[i][2] || 'Pending'),
      bathroomDate: sunLabel,
      groceriesPerson: String(rows[i][3] || ''), groceriesStatus: String(rows[i][4] || 'Pending'),
      groceriesDate: sunLabel,
      menuText: String(rows[i][5] || ''), kitchenPerson: String(rows[i][6] || '')
    };
  }
  return null;
}

/**
 * LEAVE / DELETE ACCOUNT (24 Dec 2026) — implement at backend cutover:
 * Action=DeleteAccount {person,leftDate} + Admin left_<person>=date.
 * Reassign future Pending bathroom/groceries/menu/kitchen duties to the
 * next available person in cycle (skip left/away), shift later turns,
 * add change note; past Done/history unchanged. Clear announcement,
 * cancel reminders, remove push subscriptions, post one bot chat
 * message naming the nearest reassigned duty. Admin restore clears
 * left_<person>; no back-filling. Never delete chat/ratings/history.
 */
