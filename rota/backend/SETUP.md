# Flat Rota Backend — one-time setup (owner, about 5 minutes)

This switches the app to its own autonomous backend. Do it on a laptop.

1. Open the Google Sheet **Flat Rota**.
2. Menu: **Extensions → Apps Script**.
3. Delete the sample code. For each file in `backend/` (Config, Data,
   Duties, Chat, Bot, Reminders, Approvals, Email, Notifications, Main): click **+**
   next to Files → Script, name it the same, paste the file's contents.
4. In the function dropdown choose **setup**, click **Run**.
5. Google asks for authorisation (this is the one tap only the owner can
   do): **Review permissions → choose your account → Advanced →
   Go to project → Allow**. It needs sheet + Gmail + triggers access.
6. Check the sheet: new tabs `BackendState` and `BackendLogs` appear,
   and BackendLogs says "Setup complete".
7. Test checklist (before cutover): send a chat message from the app and
   see it land in the Chat tab within ~1 minute; set a reminder 2
   minutes ahead and see the bot message + email; ask @flatrota with
   the app closed on all phones and see one bot reply.
8. Only after tests pass: set `CONFIG.cutover = true` in Main.gs, and
   tell Muse to retire its 5-minute processor to audit-only.

## Push notifications — one-time Firebase setup (owner, about 5 minutes)

Notifications are free (Firebase Cloud Messaging, no per-message fee).
Until this is done, the app honestly shows "setup pending" and sends no
notifications; alerts still show in app/chat with badge.

1. Go to console.firebase.google.com, sign in with your Google account,
   **Add project** → name it `Flat Rota` → create (Analytics optional/off).
2. Project overview → **Web** icon (`</>`) → register app `Flat Rota`.
   Copy the config values shown (apiKey, authDomain, projectId,
   messagingSenderId, appId) and give them to Muse to paste into
   `PUSH_CONFIG.firebase` in rota/index.html.
3. Project Settings (gear) → **Cloud Messaging** tab → Web Push
   certificates → **Generate key pair**. Copy the public key to Muse
   for `PUSH_CONFIG.vapidPublicKey`.
4. Project Settings → **Service accounts** → Generate new private key.
   In Apps Script: Project Settings → Script Properties → add
   `FCM_PROJECT_ID` (your project id) and `FCM_SERVICE_ACCOUNT`
   (the whole downloaded JSON as one line). Never share this file in
   chat or commit it to GitHub.
5. On each phone: open Flat Rota → Message → gear → Turn on
   notifications. iPhone: first Share → Add to Home Screen, open from
   that icon, then turn on. Send a test @mention and check the phone
   notification arrives; tap it — it should open flat chat.
