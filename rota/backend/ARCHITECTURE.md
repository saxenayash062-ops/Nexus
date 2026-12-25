# Flat Rota — Architecture

Version: 2026-12-24-flat-bugfix-2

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
| Duties.gs | Current-week duty data from Tracker (effective persons) |
| DutyEngine.gs | Deterministic duty-action planner + executor; shadow mode until cutover |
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
chat, bot, reminders, media/voice, stickers/GIFs, ratings,
announcements, money (later), history. Frontend modules live in
labelled sections of rota/index.html; backend modules are backend/*.gs.

**Feature flags** (Settings, per person/phone; main + chat settings sync):
Flat chat on/off, Chat sounds, Mention badge, Bot welcome,
Bot can join chats, Voice messages, Show photos/GIFs automatically,
Chat wallpaper, Message size, Photo quality. Turning chat off hides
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
