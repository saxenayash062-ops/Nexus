/**
 * Flat Rota Backend — DutyEngine module (25 Dec 2026)
 * ---------------------------------------------------
 * Deterministic port of processor-body.txt. planDutyAction_ is PURE:
 * given a state snapshot + one form action it returns the exact ops
 * (sheet sets/appends, score changes, state-log writes, flags) the
 * Muse processor would apply. No sheet access inside the planner, so
 * it is unit-testable in Node (test-duty-engine.js) and safe in
 * shadow mode: Main logs the plan, applies nothing, cutover=false.
 * applyDutyPlan_ executes a plan; only called after cutover flip
 * (zero shadow diffs + owner approval). Email never sent (removed
 * 24 Dec) — flags carry what Yash must be told instead.
 *
 * Tracker schema (verified live 25 Dec 2026, header row 1):
 *  A Week label | B Groceries person | C Groceries status |
 *  D-I Menu Mon-Sat | J Bathroom label | K Bathroom person |
 *  L Bathroom status | M Monday (yyyy-MM-dd) | N Bathroom date override
 * Scores: A Person B Score C Streak (rows 2-5 people order).
 * Ratings: A Date B Type C Person rated D Rated by E Stars F Monday.
 * Notes: A Person ("All"=activity) B Message C Date.
 * Payments: A Person B Item C Month D Paid date.
 * Admin: A Key B Value (+ theme C/D). Dashboard emails rows 18-21 col C.
 */

function deParseDate_(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v).trim());
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  var d = new Date(v);
  return isNaN(d.getTime()) ? null : new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}
function deIso_(d) {
  return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
}
function deAddDays_(d, n) { var x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; }
var DE_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
var DE_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function deLabel_(d) { return DE_DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + DE_MONTHS[d.getUTCMonth()]; }
function deJson_(v, fallback) {
  if (v && typeof v === 'object') return v;
  try { var p = JSON.parse(String(v || '')); return (p === null || p === undefined) ? fallback : p; }
  catch (e) { return fallback; }
}
function deNextInCycle_(cycle, person) {
  var i = cycle.indexOf(person);
  return cycle[((i === -1 ? 0 : i) + 1) % cycle.length];
}
function deIsAway_(admin, person, date) {
  var v = admin['away_' + person];
  if (!v) return false;
  var p = String(v).split('|');
  if (p.length < 2) return false;
  var a = deParseDate_(p[0]), b = deParseDate_(p[1]);
  return !!(a && b && date.getTime() >= a.getTime() && date.getTime() <= b.getTime());
}

/* Away-makeup queue (identical logic to website _effDuty): returns
   {mondayIso: {bath, groc}} effective persons from current week on. */
function deEffective_(state) {
  var rows = state.tracker, admin = state.admin || {};
  var curIdx = deCurrentWeekIdx_(state);
  var map = {};
  if (curIdx === -1) return map;
  function queueFrom(cycle, person) {
    var i = cycle.indexOf(person); if (i === -1) i = 0;
    var q = []; for (var k = 0; k < cycle.length; k++) q.push(cycle[(i + k) % cycle.length]);
    return q;
  }
  function run(cycle, personCol, statusCol, dateOf, key) {
    var first = rows[curIdx];
    var queue = queueFrom(cycle, String(first[personCol] || ''));
    var skipped = {};
    for (var wi = curIdx; wi < rows.length; wi++) {
      var r = rows[wi], monday = deParseDate_(r[12]);
      if (!monday) continue;
      var base = String(r[personCol] || ''), status = String(r[statusCol] || 'Pending');
      var mk = deIso_(monday);
      if (!map[mk]) map[mk] = {};
      if (cycle.indexOf(base) === -1) continue;
      if (status === 'Done' || status === 'Missed') {
        map[mk][key] = base; delete skipped[base];
        queue = queueFrom(cycle, deNextInCycle_(cycle, base));
        continue;
      }
      if (status === 'Passed') {
        var to = deNextInCycle_(cycle, base);
        map[mk][key] = to;
        queue = queueFrom(cycle, deNextInCycle_(cycle, to));
        continue;
      }
      var dutyDate = dateOf(r, monday), assigned = null;
      for (var qi = 0; qi < queue.length; qi++) {
        if (deIsAway_(admin, queue[qi], dutyDate)) skipped[queue[qi]] = 1;
        else { assigned = queue[qi]; break; }
      }
      if (assigned === null) assigned = queue[0];
      if (skipped[assigned]) delete skipped[assigned];
      map[mk][key] = assigned;
      queue = queue.filter(function (p) { return p !== assigned; });
      queue.push(assigned);
    }
  }
  run(CONFIG.bathroomCycle, 10, 11, function (r, mon) { return deParseDate_(r[13]) || deAddDays_(mon, 6); }, 'bath');
  run(CONFIG.groceriesCycle, 1, 2, function (r, mon) { return deAddDays_(mon, -1); }, 'groc');
  return map;
}
function deCurrentWeekIdx_(state) {
  var today = deParseDate_(state.today), best = -1, bestTime = -Infinity;
  for (var i = 1; i < state.tracker.length; i++) {
    var mon = deParseDate_(state.tracker[i][12]);
    if (mon && mon.getTime() <= today.getTime() && mon.getTime() > bestTime) { best = i; bestTime = mon.getTime(); }
  }
  return best;
}
function deRowByMonday_(state, mondayIso) {
  for (var i = 1; i < state.tracker.length; i++) {
    var mon = deParseDate_(state.tracker[i][12]);
    if (mon && deIso_(mon) === mondayIso) return i;
  }
  return -1;
}

/**
 * Pure planner. state: {today:'yyyy-MM-dd', tracker:[[...]], admin:{},
 * ratings:[[...]], payments:[[...]], passLog:{}, forgotLog:{},
 * scoreKeys:[keys already applied]}
 * act: {name, action, task, value, responseDate:'yyyy-MM-dd'}
 * Returns {ops:[], flags:[]} — flags = tell Yash (shadow: log only).
 */
function planDutyAction_(state, act) {
  var ops = [], flags = [];
  var name = String(act.name || ''), action = String(act.action || ''),
      task = String(act.task || ''), value = act.value;
  var today = deParseDate_(state.today), todayIso = state.today;
  var respDate = act.responseDate || todayIso;
  var rows = state.tracker, admin = state.admin || {};
  var cur = deCurrentWeekIdx_(state), nxt = cur === -1 ? -1 : cur + 1;
  var eff = deEffective_(state);
  var scoreKeys = {};
  (state.scoreKeys || []).forEach(function (k) { scoreKeys[k] = true; });

  function set(tab, rowIdx0, col1, v) { ops.push({ kind: 'set', tab: tab, row: rowIdx0 + 1, col: col1, value: v }); }
  function append(tab, values) { ops.push({ kind: 'append', tab: tab, values: values }); }
  function note(person, msg) { append(CONFIG.tabs.notes, [person, msg, todayIso]); }
  function activity(msg) { note('All', msg); }
  function score(person, delta, streak, key, reason) {
    if (key && scoreKeys[key]) return;
    if (key) scoreKeys[key] = true;
    ops.push({ kind: 'score', person: person, delta: delta, streak: streak || null, key: key || null, reason: reason || '' });
  }
  function effPerson(rowIdx, key, col) {
    var mon = deParseDate_(rows[rowIdx][12]);
    var e = mon && eff[deIso_(mon)];
    return (e && e[key]) || String(rows[rowIdx][col] || '');
  }
  function mondayOf(rowIdx) { return deParseDate_(rows[rowIdx][12]); }
  function bathDate(rowIdx) { return deParseDate_(rows[rowIdx][13]) || deAddDays_(mondayOf(rowIdx), 6); }
  function grocDate(rowIdx) { return deAddDays_(mondayOf(rowIdx), -1); }
  function menuBlank(rowIdx) {
    for (var c = 3; c <= 8; c++) if (String(rows[rowIdx][c] || '').trim()) return false;
    return true;
  }
  function doneScore(dutyPerson, dutyDate) {
    if (name === dutyPerson) {
      if (today.getTime() <= dutyDate.getTime())
        score(dutyPerson, 2, 'inc', null, 'Done on time');
    } else {
      score(dutyPerson, -5, 'reset', null, 'Done marked by ' + name + ' on behalf');
      flags.push(name + ' marked ' + dutyPerson + "'s duty Done on behalf.");
    }
  }
  function passDuty(rowIdx, isBath, logKey) {
    var personCol = isBath ? 10 : 1, statusCol = isBath ? 11 : 2;
    var cycle = isBath ? CONFIG.bathroomCycle : CONFIG.groceriesCycle;
    var v = deJson_(value, {});
    var oldPerson = (v && v.person) ? String(v.person) : effPerson(rowIdx, isBath ? 'bath' : 'groc', personCol);
    var sheetPerson = String(rows[rowIdx][personCol] || '');
    var nextPerson = deNextInCycle_(cycle, sheetPerson === oldPerson ? sheetPerson : oldPerson);
    if (nextPerson === oldPerson) nextPerson = deNextInCycle_(cycle, nextPerson);
    set(CONFIG.tabs.tracker, rowIdx, personCol + 1, nextPerson);
    set(CONFIG.tabs.tracker, rowIdx, statusCol + 1, 'Pending');
    if (isBath) set(CONFIG.tabs.tracker, rowIdx, 14, '');
    var passLog = deJson_(JSON.stringify(state.passLog || {}), {});
    passLog[logKey] = { from: oldPerson, to: nextPerson, monday: deIso_(mondayOf(rowIdx)) };
    ops.push({ kind: 'state', key: 'pass-log', value: JSON.stringify(passLog) });
    score(oldPerson, -2, 'reset', null, 'Passed duty');
    var dutyDate = isBath ? bathDate(rowIdx) : grocDate(rowIdx);
    var what = isBath ? 'Bathroom duty' : 'Groceries order';
    activity(what + ' for ' + deLabel_(dutyDate) + ' was passed from ' + oldPerson + ' to ' + nextPerson + '.');
    note(nextPerson, 'Turn shifted to you: ' + oldPerson + ' marked away, so you ' +
      (isBath ? 'clean the bathroom by ' + deLabel_(dutyDate) + '.'
              : 'order groceries by ' + deLabel_(dutyDate) + ' and add the menu for ' +
                deLabel_(mondayOf(rowIdx)) + '–' + deLabel_(deAddDays_(mondayOf(rowIdx), 6)) + '.'));
    flags.push(oldPerson + ' passed ' + (isBath ? 'bathroom' : 'groceries') + ' duty for ' +
      deLabel_(dutyDate) + ' to ' + nextPerson + '.');
  }

  if (action === 'Ping' || cur === -1 && action !== 'Admin' && action !== 'Email') return { ops: ops, flags: flags };

  if (action === 'Done' && (task === 'Groceries' || task === 'GroceriesNext' || task === 'Bathroom')) {
    var isBath = task === 'Bathroom';
    var v = deJson_(value, {});
    var rowIdx;
    if (v && v.monday) {
      rowIdx = deRowByMonday_(state, String(v.monday).slice(0, 10));
      if (rowIdx === -1) { flags.push('Done ignored: no Tracker row for Monday ' + v.monday + '.'); return { ops: ops, flags: flags }; }
      if (v.person && String(rows[rowIdx][isBath ? 10 : 1] || '') !== String(v.person) &&
          effPerson(rowIdx, isBath ? 'bath' : 'groc', isBath ? 10 : 1) !== String(v.person)) {
        flags.push('Done ignored: ' + v.person + ' is not the duty person that week.');
        return { ops: ops, flags: flags };
      }
    } else {
      rowIdx = task === 'GroceriesNext' ? nxt : cur;
      /* Already Done this week + previous week Pending same person: previous. */
      var statusCol = isBath ? 11 : 2, personCol = isBath ? 10 : 1;
      if (task !== 'GroceriesNext' && String(rows[rowIdx][statusCol] || '') === 'Done' &&
          rowIdx - 1 >= 1 && String(rows[rowIdx - 1][statusCol] || '') === 'Pending' &&
          String(rows[rowIdx - 1][personCol] || '') === String(rows[rowIdx][personCol] || '')) rowIdx = rowIdx - 1;
    }
    if (rowIdx < 1 || rowIdx >= rows.length) return { ops: ops, flags: flags };
    var dutyPerson = effPerson(rowIdx, isBath ? 'bath' : 'groc', isBath ? 10 : 1);
    set(CONFIG.tabs.tracker, rowIdx, (isBath ? 11 : 2) + 1, 'Done');
    doneScore(dutyPerson, isBath ? bathDate(rowIdx) : grocDate(rowIdx));
    activity((isBath ? 'Bathroom duty' : 'Groceries order') + ' for ' +
      deLabel_(isBath ? bathDate(rowIdx) : grocDate(rowIdx)) + ' was marked Done for ' + dutyPerson + '.');
    return { ops: ops, flags: flags };
  }

  if (action === 'Done' && task === 'Kitchen') {
    var kv = deJson_(value, {});
    ops.push({ kind: 'admin', key: 'kitchen_done', value: String(kv.month || '') });
    activity('Kitchen organising duty was marked Done for ' + (kv.person || name) + '.');
    flags.push('Kitchen duty marked Done for ' + (kv.person || name) + ' (' + (kv.month || '') + ').');
    return { ops: ops, flags: flags };
  }

  if (action === 'Passed') {
    if (task === 'Bathroom') {
      var pv = deJson_(value, {});
      var pRow = pv && pv.monday ? deRowByMonday_(state, String(pv.monday).slice(0, 10)) : cur;
      if (pRow >= 1) passDuty(pRow, true, 'Bathroom');
    } else if (task === 'Groceries') passDuty(cur, false, 'Groceries');
    else if (task === 'GroceriesNext' && nxt < rows.length) passDuty(nxt, false, 'GroceriesNext');
    return { ops: ops, flags: flags };
  }

  if (action === 'Undo') {
    if (task === 'BathroomForgot') {
      var fv = deJson_(value, {});
      var fLog = deJson_(JSON.stringify(state.forgotLog || {}), {});
      var entry = fv && fLog[String(fv.monday || '').slice(0, 10)];
      var missedRow = fv ? deRowByMonday_(state, String(fv.monday || '').slice(0, 10)) : -1;
      if (entry && missedRow >= 1 && missedRow + 1 < rows.length &&
          String(rows[missedRow + 1][10] || '') === String(fv.person) &&
          String(rows[missedRow + 1][11] || '') === 'Pending') {
        (entry.original || []).forEach(function (o) {
          var ri = deRowByMonday_(state, o.monday);
          if (ri >= 1) set(CONFIG.tabs.tracker, ri, 11, o.person);
        });
        set(CONFIG.tabs.tracker, missedRow, 12, 'Pending');
        delete fLog[String(fv.monday).slice(0, 10)];
        ops.push({ kind: 'state', key: 'forgot-log', value: JSON.stringify(fLog) });
        activity('Bathroom duty for ' + deLabel_(bathDate(missedRow)) + ' was marked not missed again, so it is back to Pending for ' + fv.person + '.');
        flags.push('Forgot undo applied for ' + fv.person + '.');
      }
      return { ops: ops, flags: flags };
    }
    var isBathU = task === 'Bathroom';
    var uv = deJson_(value, {});
    if (uv && uv.monday) {
      var uRow = deRowByMonday_(state, String(uv.monday).slice(0, 10));
      if (uRow >= 1) {
        set(CONFIG.tabs.tracker, uRow, (isBathU ? 11 : 2) + 1, 'Pending');
        activity((isBathU ? 'Bathroom duty' : 'Groceries order') + ' for ' +
          deLabel_(isBathU ? bathDate(uRow) : grocDate(uRow)) +
          ' was marked not done again, so it is back to Pending for ' + (uv.person || '') + '.');
      }
      return { ops: ops, flags: flags };
    }
    var uIdx = task === 'GroceriesNext' ? nxt : cur;
    var logKey = task === 'GroceriesNext' ? 'GroceriesNext' : task;
    var pLog = deJson_(JSON.stringify(state.passLog || {}), {});
    var pEntry = pLog[logKey];
    var pCol = isBathU ? 10 : 1, sCol = isBathU ? 11 : 2;
    if (pEntry && pEntry.monday === deIso_(mondayOf(uIdx)) &&
        String(rows[uIdx][pCol] || '') === pEntry.to) {
      set(CONFIG.tabs.tracker, uIdx, pCol + 1, pEntry.from);
      set(CONFIG.tabs.tracker, uIdx, sCol + 1, 'Pending');
      delete pLog[logKey];
      ops.push({ kind: 'state', key: 'pass-log', value: JSON.stringify(pLog) });
      activity((isBathU ? 'Bathroom duty' : 'Groceries order') + ' for ' +
        deLabel_(isBathU ? bathDate(uIdx) : grocDate(uIdx)) +
        ' was changed back from ' + pEntry.to + ' to ' + pEntry.from + '.');
    } else {
      set(CONFIG.tabs.tracker, uIdx, sCol + 1, 'Pending');
    }
    return { ops: ops, flags: flags };
  }

  if (action === 'Forgot' && task === 'Bathroom') {
    var gv = deJson_(value, {});
    var gRow = gv ? deRowByMonday_(state, String(gv.monday || '').slice(0, 10)) : -1;
    if (gRow < 1 || String(rows[gRow][10] || '') !== String(gv.person)) {
      flags.push('Forgot ignored: validation failed for ' + (gv && gv.person) + '.');
      return { ops: ops, flags: flags };
    }
    if (String(rows[gRow][11] || '') === 'Missed') return { ops: ops, flags: flags };
    if (String(rows[gRow][11] || '') !== 'Pending' || today.getTime() <= bathDate(gRow).getTime()) {
      flags.push('Forgot ignored: duty not past/Pending for ' + gv.person + '.');
      return { ops: ops, flags: flags };
    }
    var original = [];
    for (var ri2 = gRow + 1; ri2 < rows.length; ri2++) {
      var mon2 = deParseDate_(rows[ri2][12]);
      if (mon2) original.push({ monday: deIso_(mon2), person: String(rows[ri2][10] || '') });
    }
    var gLog = deJson_(JSON.stringify(state.forgotLog || {}), {});
    gLog[deIso_(mondayOf(gRow))] = { person: gv.person, markedBy: name, date: todayIso, original: original };
    ops.push({ kind: 'state', key: 'forgot-log', value: JSON.stringify(gLog) });
    set(CONFIG.tabs.tracker, gRow, 12, 'Missed');
    if (gRow + 1 < rows.length) {
      set(CONFIG.tabs.tracker, gRow + 1, 11, gv.person);
      set(CONFIG.tabs.tracker, gRow + 1, 12, 'Pending');
      for (var ri3 = gRow + 2; ri3 < rows.length; ri3++)
        set(CONFIG.tabs.tracker, ri3, 11, original[ri3 - gRow - 2].person);
    }
    score(gv.person, -10, 'reset', 'missed:Bathroom:' + deIso_(bathDate(gRow)) + ':' + gv.person, 'Missed bathroom duty');
    var repeatDate = gRow + 1 < rows.length ? bathDate(gRow + 1) : deAddDays_(bathDate(gRow), 7);
    note(gv.person, 'You missed bathroom duty on ' + deLabel_(bathDate(gRow)) +
      ', so your duty repeats on ' + deLabel_(repeatDate) + '.');
    activity('Bathroom duty for ' + deLabel_(bathDate(gRow)) + ' was missed by ' + gv.person +
      ', so it repeats on ' + deLabel_(repeatDate) + '.');
    flags.push(name + ' marked ' + gv.person + ' forgot bathroom duty; repeats ' + deLabel_(repeatDate) + '.');
    return { ops: ops, flags: flags };
  }

  if (action === 'Reschedule' && task === 'Bathroom') {
    var rv = deJson_(value, {});
    var rRow = rv ? deRowByMonday_(state, String(rv.monday || '').slice(0, 10)) : -1;
    var newDate = rv ? deParseDate_(rv.date) : null;
    if (rRow < 1 || !newDate || String(rows[rRow][10] || '') !== String(rv.person) &&
        effPerson(rRow, 'bath', 10) !== String(rv.person) ||
        String(rows[rRow][11] || '') !== 'Pending' ||
        newDate.getTime() < deAddDays_(mondayOf(rRow), 3).getTime() ||
        newDate.getTime() > deAddDays_(mondayOf(rRow), 9).getTime()) {
      flags.push('Reschedule ignored: invalid for ' + (rv && rv.person) + '.');
      return { ops: ops, flags: flags };
    }
    set(CONFIG.tabs.tracker, rRow, 14, deIso_(newDate));
    note(rv.person, 'Your bathroom duty moved to ' + deLabel_(newDate) + '.');
    activity('Bathroom duty for ' + rv.person + ' was moved from ' +
      deLabel_(deAddDays_(mondayOf(rRow), 6)) + ' to ' + deLabel_(newDate) + '.');
    flags.push(name + ' moved ' + rv.person + "'s bathroom duty to " + deLabel_(newDate) + '.');
    return { ops: ops, flags: flags };
  }

  if (action === 'Menu') {
    var dishes = deJson_(value, []);
    if (!Array.isArray(dishes)) dishes = [];
    var mRow;
    if (task === 'Next') mRow = nxt;
    else if (task === 'Current') mRow = cur;
    else {
      mRow = -1;
      var sixAgo = deAddDays_(today, -6).getTime(), bestDiff = Infinity;
      for (var mi = 1; mi < rows.length; mi++) {
        if (String(rows[mi][1] || '') !== name) continue;
        var mm = mondayOf(mi);
        if (mm && mm.getTime() >= sixAgo && Math.abs(mm.getTime() - today.getTime()) < bestDiff) {
          bestDiff = Math.abs(mm.getTime() - today.getTime()); mRow = mi;
        }
      }
      if (mRow === -1) mRow = cur;
    }
    if (mRow < 1 || mRow >= rows.length) return { ops: ops, flags: flags };
    var wasBlank = menuBlank(mRow);
    var grocPerson = effPerson(mRow, 'groc', 1);
    for (var c2 = 0; c2 < 6; c2++)
      set(CONFIG.tabs.tracker, mRow, 4 + c2, String(dishes[c2] || ''));
    if (wasBlank && name !== grocPerson)
      score(grocPerson, -5, 'reset', null, 'Menu added by ' + name + ' on behalf');
    else if (name === grocPerson && today.getTime() < grocDate(mRow).getTime())
      score(grocPerson, 2, 'inc', 'menu-bonus:' + deIso_(mondayOf(mRow)) + ':' + grocPerson, 'Menu added before order Sunday');
    return { ops: ops, flags: flags };
  }

  if (action === 'Remind') {
    var dutyType, dutyPerson2, dutyMonday, rowForDuty;
    if (task === 'Bathroom') {
      var bv = deJson_(value, {});
      dutyType = 'Bathroom'; dutyPerson2 = String(bv.person || '');
      dutyMonday = String(bv.monday || '').slice(0, 10);
      rowForDuty = deRowByMonday_(state, dutyMonday);
      if (rowForDuty >= 1 && String(rows[rowForDuty][11] || '') === 'Done')
        return { ops: ops, flags: flags };
    } else { /* MenuCurrent / MenuNext */
      dutyType = task;
      rowForDuty = task === 'MenuNext' ? nxt : cur;
      if (rowForDuty < 1 || rowForDuty >= rows.length) return { ops: ops, flags: flags };
      dutyPerson2 = String(value || '') || effPerson(rowForDuty, 'groc', 1);
      dutyMonday = deIso_(mondayOf(rowForDuty));
      if (!menuBlank(rowForDuty) || String(rows[rowForDuty][2] || '') === 'Done')
        return { ops: ops, flags: flags };
    }
    var key = 'remind:' + respDate + ':' + name + ':' + dutyType + ':' + dutyPerson2 + ':' + dutyMonday;
    var legacyHit = (state.scoreKeys || []).some(function (k) {
      var p = String(k).split(':');
      return p[0] === 'remind' && p.length >= 6 && p[1] === dutyType &&
        p[3] === dutyPerson2 && p[4] === name;
    });
    if (scoreKeys[key] || legacyHit) return { ops: ops, flags: flags }; /* duplicate: no score/note */
    score(dutyPerson2, -3, null, key, 'Remind by ' + name);
    if (task === 'Bathroom') {
      note(dutyPerson2, name + ' reminded you: bathroom duty for ' +
        deLabel_(rowForDuty >= 1 ? bathDate(rowForDuty) : today) + ' is still pending.');
    } else {
      note(dutyPerson2, name + ' reminded you: the menu for ' + deLabel_(mondayOf(rowForDuty)) +
        '–' + deLabel_(deAddDays_(mondayOf(rowForDuty), 6)) + ' is still missing.');
    }
    flags.push(name + ' reminded ' + dutyPerson2 + ' (' + dutyType + ').');
    return { ops: ops, flags: flags };
  }

  if (action === 'Rate') {
    var tv = deJson_(value, {});
    var stars = Number(tv.stars), person = String(tv.person || '');
    var mondayIso = String(tv.monday || '').slice(0, 10);
    if (!stars || stars < 1 || stars > 5 || name === person) return { ops: ops, flags: flags };
    if (CONFIG.people.indexOf(person) === -1) {
      var tRow = deRowByMonday_(state, mondayIso);
      if (tRow < 1) return { ops: ops, flags: flags };
      person = task === 'Menu' ? effPerson(tRow, 'groc', 1) : effPerson(tRow, 'bath', 10);
      if (name === person) return { ops: ops, flags: flags };
    }
    var ratings = state.ratings || [], found = -1;
    for (var i2 = 1; i2 < ratings.length; i2++) {
      if (String(ratings[i2][1]) === task && String(ratings[i2][2]) === person &&
          String(ratings[i2][3]) === name &&
          String(ratings[i2][5]).slice(0, 10) === mondayIso) { found = i2; break; }
    }
    if (found >= 1) {
      set(CONFIG.tabs.ratings, found, 1, todayIso);
      set(CONFIG.tabs.ratings, found, 5, stars);
    } else {
      append(CONFIG.tabs.ratings, [todayIso, task, person, name, stars, mondayIso]);
      var delta = stars === 5 ? 1 : (stars <= 2 ? -1 : 0);
      if (delta) score(person, delta, null,
        'rate:' + task + ':' + mondayIso + ':' + person + ':' + name, 'Rating ' + stars + ' stars');
    }
    return { ops: ops, flags: flags };
  }

  if (action === 'BillPaid') {
    var payments = state.payments || [], exists = false;
    for (var i3 = 1; i3 < payments.length; i3++)
      if (String(payments[i3][0]) === name && String(payments[i3][1]) === task &&
          String(payments[i3][2]) === String(value)) exists = true;
    if (!exists) append(CONFIG.tabs.payments, [name, task, String(value || ''), todayIso]);
    return { ops: ops, flags: flags };
  }

  if (action === 'Email') {
    var idx = CONFIG.people.indexOf(name);
    if (idx !== -1) ops.push({ kind: 'set', tab: CONFIG.tabs.dashboard, row: 18 + idx, col: 3, value: String(value || '') });
    return { ops: ops, flags: flags };
  }

  if (action === 'DeleteAccount') {
    var dv = deJson_(value, {});
    var dPerson = String(dv.person || name);
    var dIdx = CONFIG.people.indexOf(dPerson);
    if (dIdx !== -1) ops.push({ kind: 'set', tab: CONFIG.tabs.dashboard, row: 18 + dIdx, col: 3, value: '' });
    ops.push({ kind: 'admin', key: 'left_' + dPerson, value: String(dv.leftDate || todayIso) });
    ops.push({ kind: 'admin', key: 'announcement_' + dPerson, value: '' });
    /* Reassign future Pending duties to next available (skip left/away). */
    var nearest = null;
    for (var di = Math.max(cur, 1); di < rows.length; di++) {
      [['bath', 10, 11, CONFIG.bathroomCycle, bathDate(di)],
       ['groc', 1, 2, CONFIG.groceriesCycle, grocDate(di)]].forEach(function (spec) {
        if (String(rows[di][spec[1]] || '') !== dPerson) return;
        if (String(rows[di][spec[2]] || '') !== 'Pending') return;
        var cand = deNextInCycle_(spec[3], dPerson), guard = 0;
        while ((cand === dPerson || admin['left_' + cand] || deIsAway_(admin, cand, spec[4])) && guard++ < 8)
          cand = deNextInCycle_(spec[3], cand);
        set(CONFIG.tabs.tracker, di, spec[1] + 1, cand);
        if (!nearest) nearest = { task: spec[0] === 'bath' ? 'Bathroom' : 'Groceries', person: cand, date: spec[4] };
        activity((spec[0] === 'bath' ? 'Bathroom duty' : 'Groceries order') + ' for ' +
          deLabel_(spec[4]) + ' was reassigned from ' + dPerson + ' to ' + cand +
          ' because ' + dPerson + ' has left the flat.');
      });
    }
    ops.push({ kind: 'chat', name: CONFIG.botName, payload: { type: 'bot',
      text: dPerson + ' has left the flat.' + (nearest
        ? ' ' + nearest.task + ' duty for ' + deLabel_(nearest.date) + ' is now ' + nearest.person + "'s." : ''),
      mentions: [], actions: [] } });
    flags.push(dPerson + ' deleted/left the flat; future duties reassigned.');
    return { ops: ops, flags: flags };
  }

  if (action === 'Reward' && task === 'Bathroom') {
    var wv = deJson_(value, {});
    var wRow = deRowByMonday_(state, String(wv.monday || '').slice(0, 10));
    if (wRow < 1 || String(rows[wRow][10] || '') !== String(wv.person) ||
        String(rows[wRow][11] || '') !== 'Pending') {
      flags.push('Reward shift ignored: guard failed for ' + (wv && wv.person) + '.');
      return { ops: ops, flags: flags };
    }
    var available = CONFIG.bathroomCycle.filter(function (p) { return !deIsAway_(admin, p, bathDate(wRow)); });
    if (available.length < 3) {
      flags.push('Reward shift ignored: fewer than 3 bathroom people available that week.');
      return { ops: ops, flags: flags };
    }
    var nextAvail = deNextInCycle_(CONFIG.bathroomCycle, wv.person);
    while (deIsAway_(admin, nextAvail, bathDate(wRow))) nextAvail = deNextInCycle_(CONFIG.bathroomCycle, nextAvail);
    set(CONFIG.tabs.tracker, wRow, 11, nextAvail);
    set(CONFIG.tabs.tracker, wRow, 12, 'Pending');
    note(nextAvail, 'Bathroom duty for ' + deLabel_(bathDate(wRow)) + ' moved to you as a reward shift for ' + wv.person + '.');
    activity('Bathroom duty for ' + deLabel_(bathDate(wRow)) + ' moved from ' + wv.person +
      ' to ' + nextAvail + ' as a reward for good ratings.');
    flags.push('Reward shift: bathroom ' + deLabel_(bathDate(wRow)) + ' ' + wv.person + ' → ' + nextAvail + '.');
    return { ops: ops, flags: flags };
  }

  if (action === 'Admin') {
    var av = deJson_(value, {});
    if (task === 'Setting') {
      ops.push({ kind: 'admin', key: String(av.key || ''), value: av.value === undefined ? '' : av.value });
      if (av.key === 'swap_request' && av.value) {
        var req = deJson_(av.value, {});
        if (req.from && req.to) {
          activity(req.from + ' asked ' + req.to + ' to swap the ' + req.task +
            ' duty for ' + (req.dateLabel || req.date) + '.');
          flags.push('Swap requested: ' + req.from + ' → ' + req.to + ' (' + req.task + ').');
        }
      }
      if (av.key === 'dish_requests' && av.value) flags.push('Dish requests updated.');
    } else if (task === 'Theme') {
      ops.push({ kind: 'admin', key: 'theme', value: String(av.id || '') });
      ops.push({ kind: 'set', tab: CONFIG.tabs.admin, row: 2, col: 3, value: String(av.from || '') });
      ops.push({ kind: 'set', tab: CONFIG.tabs.admin, row: 2, col: 4, value: String(av.to || '') });
    } else if (task === 'Announcement') {
      ops.push({ kind: 'admin', key: 'announcement', value: String(av.text || '') });
    } else if (task === 'Name') {
      ops.push({ kind: 'admin', key: 'name_' + av.person, value: String(av.name || '') });
    } else if (task === 'DutyPerson' || task === 'DutyStatus' || task === 'MenuReset') {
      var aRow = deRowByMonday_(state, String(av.monday || '').slice(0, 10));
      if (aRow < 1) { flags.push('Admin ' + task + ' ignored: no row for ' + av.monday + '.'); return { ops: ops, flags: flags }; }
      var isBathA = av.task === 'Bathroom';
      var dutyDateA = isBathA ? bathDate(aRow) : grocDate(aRow);
      var oldPersonA = String(rows[aRow][isBathA ? 10 : 1] || '');
      var oldStatusA = String(rows[aRow][isBathA ? 11 : 2] || '');
      if (task === 'DutyPerson') {
        set(CONFIG.tabs.tracker, aRow, (isBathA ? 10 : 1) + 1, String(av.person || ''));
        set(CONFIG.tabs.tracker, aRow, (isBathA ? 11 : 2) + 1, 'Pending');
        activity((isBathA ? 'Bathroom' : 'Groceries') + ' duty for ' + deLabel_(dutyDateA) +
          ' was changed from ' + oldPersonA + ' to ' + av.person + ' in Admin, and its status went back to Pending.');
        if (deIsAway_(admin, String(av.person || ''), dutyDateA))
          flags.push(av.person + ' is away on ' + deLabel_(dutyDateA) + ', so the away rule will shift this duty.');
      } else if (task === 'DutyStatus') {
        set(CONFIG.tabs.tracker, aRow, (isBathA ? 11 : 2) + 1, String(av.status || 'Pending'));
        if (av.clearDate && isBathA) set(CONFIG.tabs.tracker, aRow, 14, '');
        activity((isBathA ? 'Bathroom' : 'Groceries') + ' duty for ' + deLabel_(dutyDateA) +
          ' for ' + oldPersonA + ' was marked ' + av.status + ' in Admin.');
      } else {
        for (var c3 = 0; c3 < 6; c3++) set(CONFIG.tabs.tracker, aRow, 4 + c3, '');
        set(CONFIG.tabs.tracker, aRow, 3, 'Pending');
        activity('The menu for the week starting ' + deLabel_(mondayOf(aRow)) +
          ' was cleared in Admin, and groceries went back to Pending.');
      }
      if (dutyDateA.getTime() < today.getTime() || oldStatusA === 'Done')
        flags.push('PAST-DUTY GUARD: Admin changed ' + (isBathA ? 'bathroom' : 'groceries') +
          ' duty for ' + deLabel_(dutyDateA) + ' (was ' + oldPersonA + '/' + oldStatusA +
          '). This was a past/completed duty — please confirm this change was intended.');
      flags.push('Admin ' + task + ' applied for week of ' + deLabel_(mondayOf(aRow)) + '.');
    }
    return { ops: ops, flags: flags };
  }

  flags.push('Unknown action ignored: ' + action + '/' + task + ' from ' + name + '.');
  return { ops: ops, flags: flags };
}

/* ---- Executor (cutover only) + shadow logger ---- */
function deLoadState_() {
  function adminMap() {
    var rows = readAll_(CONFIG.tabs.admin), map = {};
    for (var i = 1; i < rows.length; i++) if (rows[i][0]) map[String(rows[i][0])] = rows[i][1];
    return map;
  }
  return {
    today: Utilities.formatDate(new Date(), CONFIG.timezone, 'yyyy-MM-dd'),
    tracker: readAll_(CONFIG.tabs.tracker),
    admin: adminMap(),
    ratings: readAll_(CONFIG.tabs.ratings),
    payments: readAll_(CONFIG.tabs.payments),
    passLog: deJson_(stateGet_('pass-log'), {}),
    forgotLog: deJson_(stateGet_('forgot-log'), {}),
    scoreKeys: deJson_(stateGet_('score-keys'), [])
  };
}
function applyDutyPlan_(plan) {
  plan.ops.forEach(function (op) {
    if (op.kind === 'set') tab_(op.tab).getRange(op.row, op.col).setValue(op.value);
    else if (op.kind === 'append') appendRow_(op.tab, op.values);
    else if (op.kind === 'admin') adminSet_(op.key, op.value);
    else if (op.kind === 'state') stateSet_(op.key, op.value);
    else if (op.kind === 'chat') chatAppend_(op.name, op.payload);
    else if (op.kind === 'score') deApplyScore_(op);
  });
  plan.flags.forEach(function (f) { log_('info', 'DutyEngine', f); });
}
function deApplyScore_(op) {
  var rows = readAll_(CONFIG.tabs.scores);
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) !== op.person) continue;
    var score = Math.max(0, Math.min(100, Number(rows[i][1] || 0) + op.delta));
    var streak = Number(rows[i][2] || 0);
    if (op.streak === 'inc') streak += 1;
    if (op.streak === 'reset') streak = 0;
    tab_(CONFIG.tabs.scores).getRange(i + 1, 2).setValue(score);
    tab_(CONFIG.tabs.scores).getRange(i + 1, 3).setValue(streak);
    break;
  }
  if (op.key) {
    var keys = deJson_(stateGet_('score-keys'), []);
    if (keys.indexOf(op.key) === -1) { keys.push(op.key); stateSet_('score-keys', JSON.stringify(keys.slice(-2000))); }
  }
}
/** Shadow: plan + log diff summary, apply NOTHING. */
function shadowDutyAction_(name, action, task, value, responseDate) {
  try {
    var plan = planDutyAction_(deLoadState_(),
      { name: name, action: action, task: task, value: value, responseDate: responseDate });
    log_('info', 'DutyEngineShadow', action + '/' + task + ' from ' + name +
      ' would apply ' + plan.ops.length + ' op(s): ' +
      plan.ops.map(function (o) {
        return o.kind === 'set' ? 'set ' + o.tab + ' R' + o.row + 'C' + o.col + '=' + o.value
          : o.kind === 'score' ? 'score ' + o.person + ' ' + (o.delta > 0 ? '+' : '') + o.delta
          : o.kind;
      }).join('; ').slice(0, 400) +
      (plan.flags.length ? ' | flags: ' + plan.flags.join(' ') : ''));
    return plan;
  } catch (e) {
    log_('error', 'DutyEngineShadow', action + '/' + task + ' from ' + name + ': ' + (e && e.message ? e.message : e));
    return null;
  }
}
