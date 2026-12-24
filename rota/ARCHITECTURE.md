# Flat Rota — Architecture

Version: 2026-12-24-flat-firebase-1

## How it works (labelled diagram)

```
 Phone (app)                Bridge                 Backend + Database        Email
┌──────────────┐  writes   ┌─────────────┐  reads  ┌──────────────────┐
│ GitHub Pages │ ────────► │ Google Form │ ──────► │ Google Apps      │ ──► FCM push
│ rota/        │           │ (4 fields:  │         │ Script (1-min    │     (when set up)
│ index.html   │ ◄──────── │ Name/Action │         │ trigger, bound   │
└──────────────┘  reads    │ /Task/Value)│         │ to the sheet)    │
        ▲        (gviz,    └─────────────┘         └────────┬─────────┘
        │         45s poll,                                 │ reads/writes
        │         15s in chat)                              ▼
        └──────────────────────────────────────  Google Sheet "Flat Rota"
                                                  (database: labelled tabs)
```

- **Frontend**: one static page (`rota/index.html`), no build step. Works on
  any phone browser. Pending-save shield shows your own action instantly
  while the backend catches up.
- **Bridge**: the website cannot write to the sheet directly, so it posts
  to a Google Form (Name / Action / Task / Value). Every feature — Done,
  Menu, Swap, Chat, Bot, Reminders — uses this one labelled bridge.
- **Backend**: Google Apps Script bound to the sheet (free). A 1-minute
  time trigger runs `runAll()`: process form actions → fire reminders →
  bot scan → expire swap requests. Idempotent via processed markers.
- **Database**: the Google Sheet. Tabs: `🏠 Flat Rota` (dashboard),
  `Tracker` (weeks/duties), `Scores`, `Ratings`, `Notes` (history),
  `Money`, `Payments`, `Admin` (settings), `Chat` (messages),
  `BackendState` (markers), `BackendLogs` (debugging).
- **Chat media**: photos/voice upload to tmpfiles.org (unguessable public
  link, may expire after some weeks); the link is stored in Chat.
  GIFs: GifSnap keyless API + paste-a-link. Stickers: drawn in code.

## Backend modules (backend/*.gs — paste into Apps Script)

| File | Job |
|---|---|
| Config.gs | All flat-specific values in one labelled place |
| Data.gs | Sheet reads/writes, processed markers, logs |
| Duties.gs | Current-week duty data from Tracker |
| Chat.gs | Chat tab append/read |
| Bot.gs | @flatrota autonomous replies + intervention (dedupe, cooldown) |
| Reminders.gs | Fire due reminders (bot chat + push, once only; no email) |
| Approvals.gs | Swap request expiry (approval itself is in-app) |
| Email.gs | Removed channel: no-op guard so email cannot be sent |
| Main.gs | setup() once + runAll() loop + form processing |

## Reliability rules

- Every run is idempotent: processed response IDs, reminder-fired rows,
  and bot-answered markers prevent duplicates.
- LockService stops overlapping runs.
- Errors land in `BackendLogs`, never silently.
- A duty change affecting another person always needs their Approve tap.

## Free-tier limits (honest)

- Apps Script trigger: minimum 1 minute; daily runtime quota is generous
  for one flat. Email alerts are removed; push + in-app/bot/badge only.
- Chat latency: sender instant; others after backend run + poll
  (about 1–2 minutes with Apps Script, up to ~5 with Muse processor).
- tmpfiles media links are public-if-known and may expire; chat text,
  stickers and GIF links in the sheet are permanent.

Firebase project `flat-rota-ac441`: public config wired into `PUSH_CONFIG` 24 Dec 2026; delivery waits on the service-account secret in Script Properties + phone permission.

## Cutover state (24 Dec 2026)

Muse's 5-minute processor is still the live engine. The Apps Script
backend is written and ready; it needs Yash's one-time authorisation
(SETUP.md), then the test checklist, then `CONFIG.cutover = true` and
the Muse processor retires to audit-only.

## Attachment model (core + modules) — future-proofing

Like a gun with attachments: the core stays the same, feature modules
attach, change or detach without colliding with older features.

**Stable core** (changes rarely, everything depends on it):
people/profiles, duties + rotation + away-makeup, data bridge
(Form → backend → Sheet), settings/feature flags, shared services.

**Shared services** (modules plug in, never wire their own path):
- Alert service — push + in-app/bot/badge; email removed 24 Dec 2026.
- Approvals service — anything affecting another person needs their
  Approve tap (swap popup today; reuse for future modules).
- Storage service — sheet tabs for data; tmpfiles links for media.
- Notifications — push + chat bot messages + badge; one place decides.

**Feature modules** (each labelled, each removable):
chat, bot, reminders, media/voice, stickers/GIFs, notifications,
ratings,
announcements, money (later), history. Frontend modules live in
labelled sections of rota/index.html; backend modules are backend/*.gs.

**Feature flags** (Settings, per person/phone; main + chat settings sync):
Flat chat on/off, Chat sounds, Mention badge, Bot welcome,
Bot can join chats, Voice messages, Show photos/GIFs automatically,
Chat wallpaper, Message size, Photo quality, Phone notifications
(mention/reminder/duty/swap toggles, notification sound style). Turning chat off hides
the Message tab; home/duties/swap keep working (verified 24 Dec 2026).

**Adding a new module, step by step:**
1. Add a labelled flag in settings (default on) + PREF_DEFAULTS entry.
2. Frontend: new labelled section; read live data, write only through
   sendToSheet(name, action, task, value) with a new Action name.
3. Backend: new backend/<Module>.gs; handle the Action in Main.gs;
   processed markers make it idempotent.
4. Data: new sheet tab or additive JSON fields only — never rename or
   remove existing fields (old data must keep reading correctly).
5. Reuse shared services (approvals/notifications/storage).
6. Bump version, add CHANGELOG entry, screenshot light/dark/mobile,
   click-test, deploy once to the same link.

**Schema versioning:** payloads are JSON with a `type` field; new types
and fields are additive. Unknown types render as plain text, never
crash. Sheet tabs/columns are documented in Data.gs + this file;
migrations only add tabs/columns, never move existing ones.

## Notifications module + alert channel logic (24 Dec 2026)

Push notifications via standard Web Push service worker
(`rota/sw.js`, versioned cache, network-first shell) + Firebase Cloud
Messaging delivery (free; backend/Notifications.gs sends via FCM HTTP v1,
OAuth RS256 signed natively in Apps Script). One-time owner setup:
Firebase project + Web Push certificate (VAPID public key into
PUSH_CONFIG in index.html) + Script Properties FCM_PROJECT_ID /
FCM_SERVICE_ACCOUNT. Until then the UI says setup is pending and nothing
is faked; subscriptions are captured per device through the sheet bridge
(Action=PushSubscribe → PushSubscriptions tab, labelled columns).

Platform: Chrome/Android works in browser; iPhone needs iOS 16.4+ and
the app added to Home Screen (manifest.json, standalone) — UI explains
this in one plain line. Notification tap deep-links to chat/duty.

**Channel logic (Yash, 24 Dec 2026):** email is removed. Alerts are
push notification + in-app/bot message + badge only. Settings shows
who has notifications off; a member without a subscription still sees
the alert in app/chat. No email fallback and no email settings option.

## Platform check rule (Yash, 24 Dec 2026) — Android AND iOS, every batch
Always check Flat Rota for BOTH platforms before delivery:
- iOS Safari: visualViewport/keyboard resize, safe-area insets,
  -webkit-touch-callout / text-selection on long-press, 100dvh,
  PWA standalone (Add to Home Screen) behaviour, form accessory bar.
- Android Chrome: keyboard resize, back gesture, notification
  permission prompt, 100dvh, install prompt.
Test matrix per batch: both platforms (emulated UA/viewport +
behaviours), light + dark, widths 320 / 360 / 390.

## Visual check gate (Yash, 24 Dec 2026) — deploy blocker
Automated click tests alone are NOT checking. Before every deploy:
- Real-phone look at every screen/card/menu/popup/toast: overflow,
  cut text, wrapped labels, overlapping buttons, ragged alignment,
  content hidden under floating nav/composer. Premium-client grade
  (deep pine + cream/gold), light + dark, 320/360/390, Android + iOS.
- Long-press message menu: open/close repeatedly (outside tap, scroll,
  tab switch, keyboard, another message) — exactly one menu ever.
- Sound actually fires: instrument oscillator start + AudioContext
  state in tests; Test sound button in chat settings for device check.
- Screenshot-read each screen and each bot card type by eye; fix
  anything below premium bar, or simplify the feature.
- No stacked menus/toasts/popups anywhere (scan the pattern class).


## Media expiry honesty

Photos, videos and voice messages use tmpfiles.org free links and may
stop opening after some weeks. Chat settings says this plainly and
tells users to save important files on their phone. Chat text,
stickers and GIF links stay in the sheet record. No longer-lived free
route was verified in this batch, so storage was not switched blindly.

## Icons

The deployable manifest references `icon.svg` only. Local PNG icons
exist in the workspace, but the GitHub snapshot route is UTF-8-only
and cannot push binary PNG files; broken PNG manifest entries were
removed rather than left to 404. The Apple touch icon is embedded as
a data URI in `index.html`.
