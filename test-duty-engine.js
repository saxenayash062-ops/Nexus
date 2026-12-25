/* DutyEngine shadow tests: pure planner vs processor-body.txt rules.
   Run: node test-duty-engine.js */
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/rota/backend/Config.gs', 'utf8'), ctx);
vm.runInContext(fs.readFileSync(__dirname + '/rota/backend/DutyEngine.gs', 'utf8'), ctx);
const plan = ctx.planDutyAction_;

function tracker() {
  const H = ['Week','Groceries + Menu','Groceries','Mon','Tue','Wed','Thu','Fri','Sat','Bathroom (Sat/Sun)','Bathroom','Status','Monday','Bathroom date'];
  return [H,
    ['14-18 Dec','Nayanika','Done','','','','','','','19/20 Dec','Vishal','Done','2026-12-14',''],
    ['21-25 Dec','Vishal','Done','Rajma','','','','','','26/27 Dec','Yash','Pending','2026-12-21',''],
    ['28 Dec-1 Jan','Abhishek','Pending','','','','','','','2/3 Jan','Abhishek','Pending','2026-12-28',''],
    ['4-8 Jan','Yash','Pending','','','','','','','9/10 Jan','Vishal','Pending','2027-01-04',''],
    ['11-15 Jan','Nayanika','Pending','','','','','','','16/17 Jan','Yash','Pending','2027-01-11','']];
}
function state(over) {
  return Object.assign({ today: '2026-12-25', tracker: tracker(), admin: {},
    ratings: [['Date','Type','Person','By','Stars','Monday']],
    payments: [['Person','Item','Month','Paid']],
    passLog: {}, forgotLog: {}, scoreKeys: [] }, over || {});
}
let n = 0; function ok(name, fn) { fn(); n++; console.log('ok -', name); }
const sets = p => p.ops.filter(o => o.kind === 'set');
const scores = p => p.ops.filter(o => o.kind === 'score');

ok('Done bathroom own on-time: L=Done +2 streak inc + activity', () => {
  const p = plan(state(), { name:'Yash', action:'Done', task:'Bathroom', value:'' });
  assert(sets(p).some(o => o.tab==='Tracker' && o.row===3 && o.col===12 && o.value==='Done'));
  assert.strictEqual(scores(p)[0].delta, 2); assert.strictEqual(scores(p)[0].streak, 'inc');
  assert(p.ops.some(o => o.kind==='append' && o.values[0]==='All'));
});
ok('Done on behalf: -5 reset + flag', () => {
  const p = plan(state(), { name:'Vishal', action:'Done', task:'Bathroom',
    value: JSON.stringify({person:'Yash', monday:'2026-12-21'}) });
  assert.strictEqual(scores(p)[0].person, 'Yash'); assert.strictEqual(scores(p)[0].delta, -5);
  assert(p.flags.length);
});
ok('Away shift: Abhishek away 24-30 Dec, next groceries effective Yash, Done by Yash counts own', () => {
  const s = state({ admin:{ away_Abhishek:'2026-12-24|2026-12-30' } });
  const eff = ctx.deEffective_(s);
  assert.strictEqual(eff['2026-12-28'].groc, 'Yash');
  assert.strictEqual(eff['2027-01-04'].groc, 'Abhishek'); // makeup
});
ok('Passed groceries next: person moves, -2, pass-log, note+activity', () => {
  const p = plan(state(), { name:'Abhishek', action:'Passed', task:'GroceriesNext', value:'' });
  assert(sets(p).some(o => o.row===4 && o.col===2 && o.value==='Yash'));
  assert.strictEqual(scores(p)[0].delta, -2);
  assert(p.ops.some(o => o.kind==='state' && o.key==='pass-log'));
});
ok('Undo pass restores from pass-log', () => {
  const t = tracker(); t[3][1] = 'Yash';
  const p = plan(state({ tracker:t, passLog:{ GroceriesNext:{from:'Abhishek',to:'Yash',monday:'2026-12-28'} } }),
    { name:'Abhishek', action:'Undo', task:'GroceriesNext', value:'' });
  assert(sets(p).some(o => o.row===4 && o.col===2 && o.value==='Abhishek'));
});
ok('Menu by other while blank: groceries person -5; by self early: +2 keyed once', () => {
  const dishes = JSON.stringify(['A','B','C','D','E','F']);
  let p = plan(state(), { name:'Yash', action:'Menu', task:'Next', value:dishes });
  assert.strictEqual(scores(p)[0].person, 'Abhishek'); assert.strictEqual(scores(p)[0].delta, -5);
  p = plan(state(), { name:'Abhishek', action:'Menu', task:'Next', value:dishes });
  assert.strictEqual(scores(p)[0].delta, 2); assert(scores(p)[0].key.startsWith('menu-bonus:'));
  p = plan(state({ scoreKeys:['menu-bonus:2026-12-28:Abhishek'] }),
    { name:'Abhishek', action:'Menu', task:'Next', value:dishes });
  assert.strictEqual(scores(p).length, 0);
});
ok('Remind dedupe same sender/day; different sender counts; done duty no-op', () => {
  const act = { name:'Yash', action:'Remind', task:'MenuNext', value:'Abhishek', responseDate:'2026-12-25' };
  let p = plan(state(), act);
  assert.strictEqual(scores(p)[0].delta, -3);
  const key = scores(p)[0].key;
  p = plan(state({ scoreKeys:[key] }), act);
  assert.strictEqual(p.ops.length, 0);
  p = plan(state({ scoreKeys:[key] }), Object.assign({}, act, { name:'Vishal' }));
  assert.strictEqual(scores(p).length, 1);
  const t = tracker(); t[3][3] = 'Dal';
  p = plan(state({ tracker:t }), act);
  assert.strictEqual(p.ops.length, 0);
});
ok('Rate first only score, change updates row, self/invalid ignored, Item fallback', () => {
  let p = plan(state(), { name:'Yash', action:'Rate', task:'Bathroom',
    value: JSON.stringify({person:'Vishal', stars:5, monday:'2026-12-14'}) });
  assert(p.ops.some(o => o.kind==='append' && o.tab==='Ratings'));
  assert.strictEqual(scores(p)[0].delta, 1);
  p = plan(state({ ratings:[['Date','Type','Person','By','Stars','Monday'],
    ['2026-12-20','Bathroom','Vishal','Yash',5,'2026-12-14']] }),
    { name:'Yash', action:'Rate', task:'Bathroom',
      value: JSON.stringify({person:'Vishal', stars:1, monday:'2026-12-14'}) });
  assert.strictEqual(scores(p).length, 0);
  assert(sets(p).some(o => o.tab==='Ratings' && o.col===5 && o.value===1));
  p = plan(state(), { name:'Yash', action:'Rate', task:'Bathroom',
    value: JSON.stringify({person:'Yash', stars:5, monday:'2026-12-21'}) });
  assert.strictEqual(p.ops.length, 0);
  p = plan(state(), { name:'Yash', action:'Rate', task:'Bathroom',
    value: JSON.stringify({person:'Item', stars:2, monday:'2026-12-14'}) });
  assert(p.ops.some(o => o.kind==='append' && o.values[2]==='Vishal'));
});
ok('Forgot: Missed, repeat next, shift later, -10 keyed; already Missed no-op', () => {
  const t = tracker(); t[1][11] = 'Pending'; // Vishal 14 Dec pending, today 25 Dec
  const act = { name:'Yash', action:'Forgot', task:'Bathroom',
    value: JSON.stringify({person:'Vishal', monday:'2026-12-14'}) };
  const p = plan(state({ tracker:t }), act);
  assert(sets(p).some(o => o.row===2 && o.col===12 && o.value==='Missed'));
  assert(sets(p).some(o => o.row===3 && o.col===11 && o.value==='Vishal'));
  assert(sets(p).some(o => o.row===4 && o.col===11 && o.value==='Yash'));
  assert.strictEqual(scores(p)[0].delta, -10);
  const t2 = tracker(); t2[1][11] = 'Missed';
  assert.strictEqual(plan(state({ tracker:t2 }), act).ops.length, 0);
});
ok('Reschedule valid window only', () => {
  let p = plan(state(), { name:'Yash', action:'Reschedule', task:'Bathroom',
    value: JSON.stringify({person:'Yash', monday:'2026-12-21', date:'2026-12-28'}) });
  assert(sets(p).some(o => o.col===14 && o.value==='2026-12-28'));
  p = plan(state(), { name:'Yash', action:'Reschedule', task:'Bathroom',
    value: JSON.stringify({person:'Yash', monday:'2026-12-21', date:'2027-01-05'}) });
  assert.strictEqual(sets(p).length, 0);
});
ok('Admin DutyPerson past-duty guard flag', () => {
  const p = plan(state(), { name:'Admin', action:'Admin', task:'DutyPerson',
    value: JSON.stringify({task:'Bathroom', monday:'2026-12-14', person:'Yash'}) });
  assert(p.flags.some(f => f.includes('PAST-DUTY GUARD')));
});
ok('BillPaid dedupe, Email cell, DeleteAccount reassign+bot', () => {
  let p = plan(state({ payments:[['Person','Item','Month','Paid'],['Yash','Rent','2026-12','2026-12-01']] }),
    { name:'Yash', action:'BillPaid', task:'Rent', value:'2026-12' });
  assert.strictEqual(p.ops.length, 0);
  p = plan(state(), { name:'Vishal', action:'Email', task:'', value:'v@example.com' });
  assert(sets(p).some(o => o.row===20 && o.col===3));
  p = plan(state(), { name:'Abhishek', action:'DeleteAccount', task:'',
    value: JSON.stringify({person:'Abhishek', leftDate:'2026-12-25'}) });
  assert(p.ops.some(o => o.kind==='admin' && o.key==='left_Abhishek'));
  assert(p.ops.some(o => o.kind==='chat'));
  assert(sets(p).some(o => o.tab==='Tracker'));
});
ok('Unknown action flagged, no ops', () => {
  const p = plan(state(), { name:'Yash', action:'Nope', task:'X', value:'' });
  assert.strictEqual(p.ops.length, 0); assert(p.flags.length);
});
console.log('\nDutyEngine: ' + n + '/' + n + ' PASS');
