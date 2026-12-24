# Flat Rota — Architecture

Version: 2026-12-24-flat-chat-1

## How it works (labelled diagram)

```
 Phone (app)                Bridge                 Backend + Database        Email
┌──────────────┐  writes   ┌─────────────┐  reads  ┌──────────────────┐
│ GitHub Pages │ ────────► │ Google Form │ ──────► │ Google Apps      │ ──► Gmail
│ rota/        │           │ (4 fields:  │         │ Script (1-min    │     (reminders,
│ index.html   │ ◄──────── │ Name/Action │         │ trigger, bound   │      duty mail)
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
- **Database**: the Google Sheet. Tabs: `🏠 Flat Rota` (dashboard+emails),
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
| Reminders.gs | Fire due reminders (chat + email, once only) |
| Approvals.gs | Swap request expiry (approval itself is in-app) |
| Email.gs | All outgoing mail |
| Main.gs | setup() once + runAll() loop + form processing |

## Reliability rules

- Every run is idempotent: processed response IDs, reminder-fired rows,
  and bot-answered markers prevent duplicates.
- LockService stops overlapping runs.
- Errors land in `BackendLogs`, never silently.
- A duty change affecting another person always needs their Approve tap.

## Free-tier limits (honest)

- Apps Script trigger: minimum 1 minute; daily runtime quota is generous
  for one flat. GmailApp: ~100 emails/day (consumer account).
- Chat latency: sender instant; others after backend run + poll
  (about 1–2 minutes with Apps Script, up to ~5 with Muse processor).
- tmpfiles media links are public-if-known and may expire; chat text,
  stickers and GIF links in the sheet are permanent.

## Cutover state (24 Dec 2026)

Muse's 5-minute processor is still the live engine. The Apps Script
backend is written and ready; it needs Yash's one-time authorisation
(SETUP.md), then the test checklist, then `CONFIG.cutover = true` and
the Muse processor retires to audit-only.
