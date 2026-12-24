# Flat Rota Backend — one-time setup (owner, about 5 minutes)

This switches the app to its own autonomous backend. Do it on a laptop.

1. Open the Google Sheet **Flat Rota**.
2. Menu: **Extensions → Apps Script**.
3. Delete the sample code. For each file in `backend/` (Config, Data,
   Duties, Chat, Bot, Reminders, Approvals, Email, Main): click **+**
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
