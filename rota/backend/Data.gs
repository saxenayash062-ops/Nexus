/**
 * Flat Rota Backend — Data module
 * -------------------------------
 * All sheet reads/writes go through here. Reads are batched
 * (getValues once per tab per run) and writes are appends or
 * single-cell sets, so a run stays fast and quota-light.
 *
 * Data schema (labelled):
 *   Chat         : A Sent at (yyyy-MM-dd HH:mm IST) | B Name | C Payload JSON
 *   BackendState : A Key | B Value   (processed markers, dedupe, cooldowns)
 *   BackendLogs  : A Time IST | B Level | C Module | D Message
 *   Admin        : A Setting | B Value (app settings, away dates, swap_request)
 *   Tracker/Scores/Ratings/Notes/Money/Payments: see ARCHITECTURE.md
 */
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function tab_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh) sh = ss_().insertSheet(name);
  return sh;
}
function readAll_(name) {
  var sh = tab_(name), last = sh.getLastRow(), cols = Math.max(sh.getLastColumn(), 1);
  if (last < 1) return [];
  return sh.getRange(1, 1, last, cols).getValues();
}
function appendRow_(name, row) { tab_(name).appendRow(row); }
function nowIST_() {
  return Utilities.formatDate(new Date(), CONFIG.timezone, 'yyyy-MM-dd HH:mm');
}
/* Processed-marker store: makes every run idempotent (safe to re-run,
   no duplicate emails / bot replies). */
function stateGet_(key) {
  var rows = readAll_(CONFIG.tabs.state);
  for (var i = 1; i < rows.length; i++) if (rows[i][0] === key) return rows[i][1];
  return null;
}
function stateSet_(key, value) {
  var sh = tab_(CONFIG.tabs.state), rows = readAll_(CONFIG.tabs.state);
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === key) { sh.getRange(i + 1, 2).setValue(value); return; }
  }
  sh.appendRow([key, value]);
}
function log_(level, module, message) {
  try { appendRow_(CONFIG.tabs.logs, [nowIST_(), level, module, String(message).slice(0, 500)]); }
  catch (e) { /* logging must never break the run */ }
}
