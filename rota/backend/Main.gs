/**
 * Flat Rota Backend — Main module
 * -------------------------------
 * Entry points:
 *   setup()   — run ONCE by the owner: creates tabs + 1-minute trigger.
 *   runAll()  — the autonomous loop (trigger target). Idempotent:
 *               processed markers mean re-runs never duplicate work.
 *
 * Cutover safety: while the Muse processor is still active, keep
 * CONFIG.cutover = false; runAll then only logs what it WOULD do for
 * form actions. Chat append/reminders/bot are safe to run alongside
 * because both sides use the same markers (reminder-fired rows,
 * processed response IDs in BackendState). Flip cutover only after
 * the test checklist in SETUP.md passes.
 */
CONFIG.cutover = false;

function setup() {
  [CONFIG.tabs.chat, CONFIG.tabs.state, CONFIG.tabs.logs, CONFIG.tabs.pushSubscriptions].forEach(function (name) {
    var sh = tab_(name);
    if (sh.getLastRow() === 0) {
      var headers = name === CONFIG.tabs.chat ? ['Sent at', 'Name', 'Message']
        : name === CONFIG.tabs.state ? ['Key', 'Value']
        : name === CONFIG.tabs.pushSubscriptions ? ['Person', 'Endpoint or token', 'Platform', 'Standalone', 'Prefs JSON', 'Updated at']
        : ['Time', 'Level', 'Module', 'Message'];
      sh.appendRow(headers);
    }
  });
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'runAll') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('runAll').timeBased().everyMinutes(CONFIG.triggerMinutes).create();
  log_('info', 'Main', 'Setup complete. Backend version ' + CONFIG.version);
}

function runAll() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return; // another run in progress; skip quietly
  try {
    processFormActions_();
    fireDueReminders_();
    botScanChat_();
    expireSwapRequests_();
  } catch (e) {
    log_('error', 'Main', e && e.message ? e.message : e);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Reads new Google Form responses (the website bridge) and applies
 * them. Chat payloads append to the Chat tab. Duty actions
 * (Done/Passed/Menu/Remind/Rate/Admin) follow processor-body.txt
 * rules; they are applied here only after cutover verification.
 */
function processFormActions_() {
  var form = FormApp.openById(CONFIG.formId);
  var responses = form.getResponses();
  var done = {};
  String(stateGet_('processed-responses') || '').split(',').forEach(function (id) { if (id) done[id] = true; });
  var changed = false;
  responses.forEach(function (resp) {
    var id = resp.getId();
    if (done[id]) return;
    var answers = {};
    resp.getItemResponses().forEach(function (ir) {
      answers[ir.getItem().getTitle()] = ir.getResponse();
    });
    var name = answers['Name'] || '', action = answers['Action'] || '';
    var task = answers['Task'] || '', value = answers['Value'] || '';
    if (action === 'Chat') {
      var payload; try { payload = JSON.parse(value); } catch (e) { payload = { type: 'text', text: value }; }
      appendRow_(CONFIG.tabs.chat, [
        Utilities.formatDate(resp.getTimestamp(), CONFIG.timezone, 'yyyy-MM-dd HH:mm'),
        name, JSON.stringify(payload)
      ]);
    } else if (action === 'PushSubscribe') {
      var sub; try { sub = JSON.parse(value); } catch (e) { sub = {}; }
      appendRow_(CONFIG.tabs.pushSubscriptions, [
        name, sub.endpoint || sub.token || '', sub.platform || '',
        sub.standalone ? 'yes' : 'no', JSON.stringify(sub.prefs || {}),
        Utilities.formatDate(resp.getTimestamp(), CONFIG.timezone, 'yyyy-MM-dd HH:mm')
      ]);
    } else if (!CONFIG.cutover) {
      // Shadow mode (25 Dec 2026): deterministic DutyEngine plans the
      // action and logs would-apply ops; nothing is written. The Muse
      // processor remains the applier until zero shadow diffs + owner
      // approval flips CONFIG.cutover.
      shadowDutyAction_(name, action, task, value,
        Utilities.formatDate(resp.getTimestamp(), CONFIG.timezone, 'yyyy-MM-dd'));
      return; // leave unprocessed for the Muse processor
    } else {
      applyDutyAction_(name, action, task, value,
        Utilities.formatDate(resp.getTimestamp(), CONFIG.timezone, 'yyyy-MM-dd'));
    }
    done[id] = true; changed = true;
  });
  if (changed) stateSet_('processed-responses', Object.keys(done).slice(-2000).join(','));
}

function applyDutyAction_(name, action, task, value, responseDate) {
  // Deterministic port in DutyEngine.gs (planDutyAction_ pure planner
  // + applyDutyPlan_ executor). Reached only when CONFIG.cutover=true,
  // which requires zero shadow diffs and owner approval.
  var plan = planDutyAction_(deLoadState_(),
    { name: name, action: action, task: task, value: value, responseDate: responseDate });
  applyDutyPlan_(plan);
  log_('info', 'Main', 'Applied ' + action + '/' + task + ' from ' + name +
    ' (' + plan.ops.length + ' ops)');
}
