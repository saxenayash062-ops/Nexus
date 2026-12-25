/**
 * Flat Rota Backend — Duties module
 * ---------------------------------
 * Reads the current week from the Tracker tab, applying the same
 * away-makeup effective-person queue as the website (DutyEngine.gs
 * deEffective_) so bot answers match what flatmates see.
 * Tracker schema (verified live 25 Dec 2026):
 *   A Week label | B Groceries person | C Groceries status |
 *   D-I Menu Mon-Sat | J Bathroom label | K Bathroom person |
 *   L Bathroom status | M Monday (yyyy-MM-dd) | N Bathroom date override
 */
function currentWeek_() {
  var state = deLoadState_();
  var idx = deCurrentWeekIdx_(state);
  if (idx < 1) return null;
  var r = state.tracker[idx];
  var monday = deParseDate_(r[12]);
  var eff = deEffective_(state)[deIso_(monday)] || {};
  var menu = [];
  for (var c = 3; c <= 8; c++) menu.push(String(r[c] || ''));
  var bathDate = deParseDate_(r[13]) || deAddDays_(monday, 6);
  return {
    monday: deIso_(monday),
    bathroomPerson: eff.bath || String(r[10] || ''),
    bathroomStatus: String(r[11] || 'Pending'),
    bathroomDate: deLabel_(bathDate),
    groceriesPerson: eff.groc || String(r[1] || ''),
    groceriesStatus: String(r[2] || 'Pending'),
    groceriesDate: deLabel_(deAddDays_(monday, -1)),
    menuText: menu.filter(function (x) { return x.trim(); }).join(', '),
    menu: menu,
    kitchenPerson: String(adminSetting_('kitchen_override_person') || '')
  };
}
