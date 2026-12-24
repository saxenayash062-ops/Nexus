/**
 * Flat Rota Backend — Notifications module (attachment)
 * ------------------------------------------------------
 * Phone/browser push notifications, like Facebook. Delivery route:
 * Firebase Cloud Messaging (FCM) HTTP v1 — free, no per-message fee.
 * The app captures a per-device Web Push subscription (sw.js +
 * PushManager) and sends it through the sheet bridge as
 * Action=PushSubscribe; rows land in the "PushSubscriptions" tab
 * (labelled columns below). This module builds payloads for the four
 * event types and sends them once the owner completes one-time setup:
 *
 *   Script Properties (Apps Script > Project Settings > Script Properties):
 *     FCM_PROJECT_ID          Firebase project id
 *     FCM_SERVICE_ACCOUNT     service-account JSON (one line) — secret,
 *                             never commit it to the public repo
 *
 * Until those exist, queueNotification_() records the payload in
 * BackendLogs and sends nothing — notifications are never faked.
 * Apps Script can sign the FCM OAuth JWT (RS256) natively via
 * Utilities.computeRsaSha256Signature, which is why FCM was chosen over
 * raw Web Push (VAPID ES256 + payload encryption has no native support
 * in Apps Script) and OneSignal (extra account + third-party SDK).
 *
 * Privacy: payloads carry only the minimum text needed (who/what/duty),
 * no emails, numbers or chat history. Per-type opt-outs live in the app
 * settings (pushMention/pushReminder/pushDuty/pushSwap) and are stored
 * with each subscription row.
 */
var NOTIFICATIONS = {
  enabled: true,               // feature flag: notifications module
  tab: 'PushSubscriptions',    // A person | B endpoint/token | C platform
                               // D standalone | E prefs JSON | F updated at
  types: ['mention', 'reminder', 'duty', 'swap']
};

/** Build a push payload. url is app-relative (deep link). */
function notificationPayload_(type, title, body, url) {
  return { title: title, body: body, url: url || './', tag: 'flat-rota-' + type, type: type };
}
function mentionPayload_(fromName, snippet) {
  return notificationPayload_('mention', fromName + ' mentioned you in flat chat',
    snippet || 'Open flat chat to reply.', './#chat');
}
function reminderPayload_(what) {
  return notificationPayload_('reminder', 'Flat Rota reminder', what, './#chat');
}
function dutyPayload_(sentence) {
  return notificationPayload_('duty', 'Your flat duty', sentence, './');
}
function swapPayload_(fromName, dutySentence) {
  return notificationPayload_('swap', fromName + ' wants to shift a duty with you',
    dutySentence + ' Open Flat Rota to Approve or Reject.', './#chat');
}

/** Queue/send to one person. Returns 'sent' | 'queued-no-setup' | 'no-device'. */
function queueNotification_(person, payload) {
  var subs = pushSubscriptionsFor_(person).filter(function (s) {
    var prefs = {};
    try { prefs = JSON.parse(s.prefs || '{}'); } catch (e) {}
    var key = 'push' + payload.type.charAt(0).toUpperCase() + payload.type.slice(1);
    return prefs[key] !== false;
  });
  if (!subs.length) return 'no-device';
  var props = PropertiesService.getScriptProperties();
  var projectId = props.getProperty('FCM_PROJECT_ID');
  var serviceAccount = props.getProperty('FCM_SERVICE_ACCOUNT');
  if (!projectId || !serviceAccount) {
    log_('info','notifications', 'queued (owner setup pending) for ' + person +
      ': ' + payload.title);
    return 'queued-no-setup';
  }
  var token = fcmAccessToken_(serviceAccount);
  var sent = 0;
  subs.forEach(function (s) {
    if (fcmSend_(projectId, token, s.endpoint, payload)) sent++;
  });
  return sent ? 'sent' : 'no-device';
}

function pushSubscriptionsFor_(person) {
  var sheet = SpreadsheetApp.getActive().getSheetByName(NOTIFICATIONS.tab);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues()
    .filter(function (r) { return String(r[0]).trim() === person && String(r[1]).trim(); })
    .map(function (r) {
      return { person: r[0], endpoint: String(r[1]).trim(), platform: r[2],
               standalone: r[3], prefs: r[4], updatedAt: r[5] };
    });
}

/** OAuth2 access token for FCM HTTP v1 from a service-account JSON. */
function fcmAccessToken_(serviceAccountJson) {
  var sa = JSON.parse(serviceAccountJson);
  var now = Math.floor(Date.now() / 1000);
  function b64(obj) {
    return Utilities.base64EncodeWebSafe(JSON.stringify(obj)).replace(/=+$/, '');
  }
  var unsigned = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600
  });
  var signature = Utilities.base64EncodeWebSafe(
    Utilities.computeRsaSha256Signature(unsigned, sa.private_key)).replace(/=+$/, '');
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post',
    payload: {
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: unsigned + '.' + signature
    },
    muteHttpExceptions: true
  });
  return JSON.parse(res.getContentText()).access_token;
}

function fcmSend_(projectId, accessToken, deviceToken, payload) {
  var res = UrlFetchApp.fetch(
    'https://fcm.googleapis.com/v1/projects/' + projectId + '/messages:send', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + accessToken },
      payload: JSON.stringify({ message: {
        token: deviceToken,
        notification: { title: payload.title, body: payload.body },
        data: { url: payload.url, tag: payload.tag, type: payload.type },
        webpush: { fcm_options: { link: CONFIG.appUrl + payload.url.replace('./', '') } }
      }}),
      muteHttpExceptions: true
    });
  return res.getResponseCode() === 200;
}

/**
 * Channel decision (Yash, 24 Dec 2026 — "email hata dena"): email is
 * removed as a reminder/alert channel. Alerts = push notification +
 * in-app/bot message + badge only. No email fallback, no email option
 * in settings. A member without a subscription still sees the alert
 * in app/chat; settings shows who has notifications off.
 */
function alertChannelFor_(person) {
  return pushSubscriptionsFor_(person).length ? 'notification' : 'in-app-only';
}
function allMembersSubscribed_() {
  return CONFIG.people.every(function (p) {
    return pushSubscriptionsFor_(p).length > 0;
  });
}
