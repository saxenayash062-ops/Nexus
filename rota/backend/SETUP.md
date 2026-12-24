# Flat Rota backend + Firebase setup

Version prepared: `2026-12-24-flat-firebase-1`

Owner approval recorded by the parent agent: Yash approved backend +
Firebase setup with his Google account on 24 Dec 2026. Free tier only:
do not enable billing, do not upgrade to a paid plan, and do not create
any other account.

## Current honest state

- The live app is https://saxenayash062-ops.github.io/Nexus/rota/
- The Muse five-minute processor is still the live engine until the
  Apps Script test checklist below passes.
- `CONFIG.cutover` must stay `false` until duty actions are ported and
  verified. The current `applyDutyAction_` in `Main.gs` is deliberately
  a labelled stub; flipping cutover before porting it would stop duty
  actions being applied.
- Firebase project `flat-rota-ac441` created 24 Dec 2026; its public
  web config + Web Push public key are wired into `PUSH_CONFIG` in
  `rota/index.html` (version `2026-12-24-flat-firebase-1`). The app
  captures an FCM registration token (Firebase Messaging `getToken`,
  raw Web Push endpoint only as fallback) and sends it as
  `token`/`endpoint` with per-type `prefs` via Action=PushSubscribe.
- Push delivery is still not live until the service-account secret is
  in Apps Script Script Properties (`FCM_PROJECT_ID=flat-rota-ac441`,
  `FCM_SERVICE_ACCOUNT` secret JSON — never in repo/chat) and each
  phone grants notification permission. iPhone also needs Add to
  Home Screen first.

## A. Apps Script backend — exact browser steps

1. Sign in to Google as `saxenayash062@gmail.com`.
2. Open the Flat Rota sheet:
   https://docs.google.com/spreadsheets/d/1j_v7xvirHNBPAeEcCOVTAy3wUkxhpjspdD4ofGn2sS4/edit
3. Choose **Extensions → Apps Script**.
4. Name the project `Flat Rota Backend` if Google asks.
5. Create/paste these files from `rota/backend/`, with exactly these
   names: `Config`, `Data`, `Duties`, `Chat`, `Bot`, `Reminders`,
   `Approvals`, `Email`, `Notifications`, `Main`.
   `Email.gs` is now a no-op: email alerts were removed on 24 Dec 2026.
6. In the function dropdown choose **`setup`**, then **Run**.
7. If Google shows authorisation, use **Review permissions → choose
   `saxenayash062@gmail.com` → Advanced → Go to Flat Rota Backend →
   Allow**. Stop and report the exact screen if it asks for a password,
   OTP, recovery step, billing, or anything beyond normal Apps Script
   authorisation.
8. Confirm the sheet now has `BackendState`, `BackendLogs`, and
   `PushSubscriptions`; `BackendLogs` should say `Setup complete`.
9. Confirm **Triggers** shows one time-driven trigger for `runAll`
   every minute. Do not create duplicates.
10. No web-app deployment is required for the current design: the app
    writes through the existing Google Form bridge and reads the sheet;
    Apps Script runs from the sheet-bound trigger.

## B. Backend test checklist before cutover

Do these in order. Keep the Muse processor running during all tests.

1. Send one clearly labelled chat test message from the app. It must
   appear once in the `Chat` tab within about one minute and once in
   another profile. Delete the test message from the app afterwards.
2. Set a reminder two minutes ahead. Exactly one bot reminder message
   must appear; no email must be sent.
3. Ask `@flatrota` a duty question with the app closed on other
   phones. Exactly one bot reply must appear; no duplicate reply.
4. Verify the live `Tracker` column order against `Duties.gs` before
   trusting duty answers: A Week Monday, B Bathroom person,
   C Bathroom status, D Groceries person, E Groceries status,
   F Menu, G Kitchen person. If the live order differs, fix `Duties.gs`
   first and retest.
5. Port `applyDutyAction_` from the processor rules as one reviewed
   unit: Done/Passed/Menu/Remind/Rate/Admin, away-makeup, scores,
   history notes, one-reminder-per-person-per-duty-per-day,
   DeleteAccount/leave reassignment, announcement clearing, reminder
   cancellation, push-subscription removal, and Admin restore.
6. Test duty actions only with reversible/mock-safe actions first.
   Do not change Sunday 27 Dec 2026 real duties during setup testing.
7. Only after chat, reminder, bot, Tracker order, and duty actions all
   pass: set `CONFIG.cutover = true`, run one controlled check, then
   retire the Muse processor to audit-only.
8. Rollback: set `CONFIG.cutover = false`, disable the `runAll`
   trigger if duplicates appear, and keep/restart the Muse processor.
   Do not delete sheet rows to hide a failed test; log what happened.

## C. Firebase push — exact browser steps

1. Open https://console.firebase.google.com/ signed in as
   `saxenayash062@gmail.com`.
2. **Add project** → name `flat-rota` → continue. Analytics may be off.
   If Google asks for billing or a paid plan, stop: free only.
3. Project overview → **Web** (`</>`) → register app nickname
   `Flat Rota Web`. Do not add Firebase Hosting.
4. Copy only these public web config values into `PUSH_CONFIG.firebase`
   in `rota/index.html`: `apiKey`, `authDomain`, `projectId`,
   `messagingSenderId`, `appId`.
5. Project settings → **Cloud Messaging** → Web Push certificates →
   **Generate key pair**. Copy the public key into
   `PUSH_CONFIG.vapidPublicKey` in `rota/index.html`.
6. Project settings → **Service accounts** → **Generate new private
   key**. Treat the downloaded JSON as a secret.
7. In Apps Script: **Project Settings → Script Properties → Add script
   property**:
   - `FCM_PROJECT_ID` = `flat-rota-ac441`
   - `FCM_SERVICE_ACCOUNT` = the whole service-account JSON as one line
8. Never put `FCM_SERVICE_ACCOUNT`, the private key, or the downloaded
   JSON in chat, GitHub, memory, screenshots, or this document.
9. Deploy the public config update to the same live link, then test:
   subscription capture row appears in `PushSubscriptions`; a test
   mention/reminder sends one push; tapping it opens Flat Rota chat.
10. Real-device step still needed on each phone: allow notifications.
    Android Chrome asks in the browser. iPhone: Share → Add to Home
    Screen, open Flat Rota from the icon, then allow notifications.

## D. Remaining owner/browser card

Until a browser agent completes A–C, the exact remaining steps are:

1. Apps Script paste + `setup` run + normal Google authorisation.
2. Backend checklist, Tracker-order verification, duty-action port.
3. Firebase free project + Web app + Web Push public key.
4. Public config into `PUSH_CONFIG`; secret only into Script Properties.
5. Phone notification permission on each device; iPhone Home Screen
   install first.
6. Cutover only after verified tests; otherwise processor stays live.

## E. Instant chat — Firestore realtime (24 Dec 2026)

Chat must be instant (owner requirement). The app now writes every chat
payload to Firestore collection `flatRotaChat` AND to the Sheet bridge
(backup/history), and listens with `onSnapshot`, so other phones see
messages/reactions/deletes/reminders in under ~2 seconds. Dedupe is by
message id; offline sends queue in the pending shield + Firestore
persistence and flush on reconnect. If Firestore is unavailable the app
falls back to a 3-second sheet poll while chat is open (still faster
than the old 15s poll + up-to-5-minute processor path, but not instant).

One-time console step (owner account, free Spark plan, no billing):
1. Firebase console → project `flat-rota-ac441` → **Firestore Database**
   → **Create database** → Production mode → location `asia-south1`
   (Mumbai) if offered.
2. **Rules** tab → replace with `rota/backend/firestore.rules` → Publish.
3. Open Flat Rota chat on two phones; send from one — the other must
   show it in under ~2 seconds. That is the acceptance test.

Security note: no per-user login yet (identity/PIN deferred by owner),
so rules only allow small well-shaped chat documents in one collection
and nothing else; see comments in `firestore.rules`. Tighten to
authenticated flatmates when login ships. Never enable billing for
this; Spark free quotas (50k reads/20k writes per day) are far above
one flat's chat volume.
