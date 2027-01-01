# Flat Rota — production checklist (reel DhVvJr-RRra, 25 Dec 2026)

Architecture: static app on GitHub Pages + Google Sheet/Form bridge +
Firestore realtime chat + Apps Script backend (cutover pending).
No own server, no login, no SQL database — several reel items do not
apply yet; equivalents are noted so nothing is silently skipped.

## Done / already present
- Caching: SW network-first shell + stale-while-revalidate assets;
  sheet responses cached on phone, instant first paint, live refresh.
- Debounce/throttle: chat search debounced; refresh deduped in-flight;
  poll intervals bounded (45s data, 3s chat fallback, Firestore realtime).
- Lazy loading: chat/GIF/dish images `loading=lazy`, video preload=metadata.
- WebP: photo uploads compressed to WebP (JPEG fallback) in browser.
- Skeleton screens, optimistic chat/saves (pending-save shield),
  layout-shift guards (aspect-ratio media boxes, reserved heights),
  responsive 320/360/390, empty states, transitions + reduced-motion.
- API keys: Firebase web config is public by design, referrer-restricted
  in Google Cloud (24 Dec); service-account secret stays server-side
  (Apps Script properties, paste pending). No other keys in client.
- Rate limiting: client chat burst guard (12/10s), one-remind-per-day
  processor dedupe, Firestore rules size/shape caps.
- Input validation + XSS: esc() on all rendered text, safeUrl scheme
  whitelist, cleanText control-char strip, maxlength caps everywhere,
  Firestore rules validate keys/types/lengths.
- Backups/export: Settings → Your data → Download backup JSON;
  Google Sheet version history is the server-side backup.
- Logging: client error ring-buffer (20) + App health in Settings;
  Apps Script BackendLogs tab server-side.
- Tests: keyboard/bot/partial/production suites in repo root.
- Latency monitor: last refresh duration in Settings → App health.

## Not applicable now (with equivalent / trigger to add)
- Argon2 password hashing, RBAC, secure cookies/sessions: no login yet
  (identity/PIN deferred by Yash). Add with login at selling time;
  Firebase Auth would own hashing/sessions.
- SQL injection / indexes / N+1: no SQL. Sheet/Firestore reads are
  bounded tabs + single-collection listener; add indexes with Firestore
  queries when multi-flat.
- Redis cache, Brotli, horizontal scaling, job queue, load balancer:
  GitHub Pages CDN already serves/compresses/scales static files;
  Apps Script trigger + processor is the job queue; Firestore is the
  realtime cache. Revisit only with own backend at selling time.
- Server rate-limit/WAF: no server. Firestore rules + client guard +
  processor dedupe are the current layer; add App Check with login.

## Backend status — 1 Jan 2027 (final fix batch, version 2027-01-01-final-1)
- Live path today: static GitHub Pages app + Google Sheet/Form bridge.
  The app works on this bridge; no backend activation in this batch.
- Modules present in rota/backend/: Config, Main, DutyEngine, Duties,
  Data, Daily, Chat, Bot, Approvals, Email, Notifications, Reminders
  (.gs) + firestore.rules + ARCHITECTURE/SETUP/CHANGELOG docs.
- Cutover state: NOT activated. Config.gs carries no cutover=true
  (flag absent = shadow/off); DutyEngine stays shadow-logging only.
- Exact blockers before activation:
  1. 10/10 rating on the approved new website (Yash's gate).
  2. Yash's explicit approval to activate.
  3. Firebase service-account secret pasted into Apps Script
     properties by owner (never in repo/client code).
  4. Zero shadow diffs over several days (SETUP.md checklist).
- Activation steps (when gates pass): paste secret in Apps Script
  properties → sync .gs modules → run SETUP.md test checklist →
  set CONFIG.cutover=true → one controlled check → processor
  audit-only for one week. Rollback: cutover=false.
- Processor note: scheduled processor checks were stopped 31 Dec
  2026, so form-bridge submissions (e.g. menu) wait in the form
  responses until the processor/backend runs again.
