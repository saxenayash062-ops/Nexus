/**
 * Flat Rota Backend — Config module
 * ---------------------------------
 * Every flat-specific value lives here (or in the sheet's Admin tab),
 * never scattered through the code. A new flat / buyer edits ONLY this
 * file and the sheet. Version: see CHANGELOG.md.
 */
var CONFIG = {
  version: '2026-12-25-flat-keyboard-audit-1',
  timezone: 'Asia/Kolkata',
  appUrl: 'https://saxenayash062-ops.github.io/Nexus/rota/',
  formId: '1HRNkireqLvJCJN_bSvyMBUc3NaJ8TmW59TIY0NOY4lU',
  botName: 'FlatRota Bot',
  people: ['Yash', 'Nayanika', 'Vishal', 'Abhishek'], // display order in app
  bathroomCycle: ['Yash', 'Abhishek', 'Vishal'],
  groceriesCycle: ['Yash', 'Nayanika', 'Vishal', 'Abhishek'],
  triggerMinutes: 1,          // time-driven trigger cadence (Apps Script min = 1)
  botJoinCooldownMinutes: 10, // bot intervention cooldown
  tabs: {
    dashboard: '🏠 Flat Rota', tracker: 'Tracker', scores: 'Scores',
    ratings: 'Ratings', notes: 'Notes', money: 'Money',
    payments: 'Payments', admin: 'Admin', chat: 'Chat',
    state: 'BackendState', logs: 'BackendLogs',
    pushSubscriptions: 'PushSubscriptions'
  }
};
