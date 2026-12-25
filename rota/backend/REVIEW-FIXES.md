# Claude review fixes — status (25 Dec 2026)

Priority order agreed: safe wins now, risky refactors planned, nothing
that can break the live app for flatmates.

## Done / verified

1. **Manifest + icon exist (live-verified 25 Dec)**
   - `rota/manifest.json` → HTTP 200 on GitHub Pages.
   - `rota/icon.svg` → HTTP 200; manifest references it (any + maskable).
   - `icon-192.png` / `icon-512.png` exist locally but return 404 live:
     the GitHub snapshot push is UTF-8-only, so binary PNGs cannot be
     deployed through it. Do NOT add PNG entries to the manifest until
     they are actually deployed (a 404 icon is worse than SVG-only).
     Apple touch icon is an inline data URI in `index.html`, so iPhone
     Home Screen icon works today.

2. **Admin note (in app, chat-separate-2)**
   - Admin gate now says the password is a convenience lock on the
     phone, not real security; real login/PIN comes before selling.

3. **Sheet privacy note (in app, chat-separate-2)**
   - Settings → Your data and app health now warns: flat data lives in
     a link-readable Google Sheet; never put passwords/bank/secrets in
     chat/menu/notes; Bot chat is private in-app but stored in the
     same sheet. Stale "download a backup" text removed (backup
     download was removed 25 Dec at owner's instruction).

4. **Bot separation (chat-separate-1, live)**
   - Flat chat = flatmates only; bot never posts there, `@flatrota`
     typed in group redirects to the private Bot chat.
   - FlatRota Bot = private one-on-one per person (`thread:"bot"`,
     `botFor:<person>`); legacy bot messages/questions filtered out
     of the group; other people's bot questions/reminders hidden.

## Planned, not rushed

5. **Dish photos as external files**
   - Today: 16 dish photos embedded as base64 in `index.html`
     (~870 KB file). External copies exist in `rota/img/*.jpg`
     locally but are 404 live (same binary-push limit as PNG icons).
   - Switching `DISH_IMGS` to `img/*.jpg` before those files are
     deployed would break every menu photo. Safe sequence:
     a. Deploy `rota/img/` via a route that supports binary
        (git push from a real checkout, or GitHub web upload).
     b. Verify each `img/*.jpg` returns 200 live.
     c. Only then swap `DISH_IMGS` values to relative paths, keep
        one embedded fallback, re-test menu screens light/dark.
   - Expected win: index.html shrinks by roughly the embedded photo
     payload; photos cache separately in the service worker.

6. **Split CSS/JS out of index.html**
   - Not safe as a quick win: single-file deploy, version-check
     auto-reload, service-worker shell cache and every test harness
     assume one HTML file. A split needs: `rota/app.css` +
     `rota/app.js`, SW precache update, version bump discipline for
     three files, and full regression (keyboard 60, chat-separate,
     production, bot matrix). Do it as its own batch with the owner
     awake, never bundled with a feature change.

7. **applyDutyAction_ port (backend cutover) — SHADOW LIVE IN CODE
   25 Dec 2026 (duty-engine-shadow-1), cutover NOT flipped**
   - `backend/DutyEngine.gs`: pure planner `planDutyAction_` ported
     from `processor-body.txt` (all action families, scores,
     activity/Notes, past-duty guard, away-makeup queue) +
     `applyDutyPlan_` executor. `Main.gs` pre-cutover now shadow-logs
     would-apply ops (`DutyEngineShadow` in BackendLogs), writes
     nothing; Muse processor remains applier.
   - Evidence: `test-duty-engine.js` 13/13 (done/pass/undo/menu/
     remind-dedupe/rate/forgot/reschedule/admin-guard/bill/email/
     delete/away-makeup); replay of 93 historical duty actions vs
     current Tracker snapshot: 0 errors, 0 unknown actions. Replay is
     against today's sheet, not historical state, so it proves
     coverage/robustness, not zero diffs.
   - Remaining before cutover: sync DutyEngine.gs + Main.gs +
     Duties.gs + Config.gs into the Apps Script project, watch
     BackendLogs shadow plans vs processor results for several days,
     flip `CONFIG.cutover=true` only at zero diffs + owner approval;
     processor audit-only one week after. Rollback: cutover=false.
