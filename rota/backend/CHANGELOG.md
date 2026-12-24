# Flat Rota Changelog

## 2026-12-24-flat-chat-3
- Generative-UI bot cards: duty/menu/week/reminder/swap answers as
  interactive cards in chat (payload card field, all profiles),
  buttons route through existing actions/approval rules.

## 2026-12-24-flat-chat-2
- Chat interface redesign (best-of messaging apps): Telegram-style header
  with group avatar/member ring row + search, WhatsApp bubble grouping/
  tails/time+ticks inside bubble, iMessage tapback reactions overlapping
  bubble, Instagram-DM rounded composer with mic→send morph button.
  Floating suggestion chips kept. Bot typing indicator. All chat
  functionality/data paths unchanged.
- Announcement hide fix: normalized signature + in-memory hidden set +
  verified persistence (localStorage with sessionStorage fallback), so a
  hidden announcement stays hidden across refresh/reopen per profile; a
  new announcement from that person shows again. Hide/Remove text button
  replaced by a neat × icon top-right; Undo bar auto-expires in 6s.
- Push notifications module (feature-flagged): PWA manifest + icons,
  service worker (versioned cache, network-first, push + deep-link
  click), permission UI in chat settings + gentle prompt, per-type
  toggles (mention/reminder/duty/swap) synced main+chat settings,
  per-device subscription capture via sheet bridge, backend
  Notifications.gs (FCM HTTP v1 sender, payload builders, channel
  logic: notification primary, email fallback only until subscribed).
  Awaits one-time Firebase owner setup (SETUP.md); nothing faked.
- Email removed as reminder/alert channel (Yash): no email gate, no
  reminder-email UI/settings, no reminder emails. Alerts = push
  notification + in-app/bot message + badge. Animated reactions:
  bounce-in picker (long-press/React), magnify, pop+burst pill,
  tap again removes. Sheet loads serialized (no cross-talk).
  Notification sound:
  distinct in-app tones (Chime/Pop/Bell/Silent, preview in chat
  settings), push vibrate pattern + device sound.

## 2026-12-24-flat-chat-1
- Group chat (Message tab replaces Swap in bottom bar; Swap lives in the
  menu drawer + duty cards): @mentions with picker and gold badge,
  send/receive sounds, unread badge, reply/quote, reactions, search,
  jump-to-latest, date dividers, system pill, auto-growing input.
- Stickers (built-in flat-life set), GIFs (GifSnap keyless + paste link),
  photo/video/file upload (compressed, tmpfiles), voice messages.
- @flatrota bot: Hinglish personality, live-data duty/menu answers,
  intervention with cooldown, commands (swap/away/menu/done/remind/
  reminders) with confirmation chips; swap needs affected person's
  Approve/Reject popup. Welcome message once per profile.
- Reminders via bot command or bell button; bot message + email at due
  time; list/cancel in chat settings.
- All chat settings inside chat screen (gear): sounds, mention badge,
  bot welcome/join, voice, media auto-show, wallpaper, font size,
  photo quality, my reminders. Main Settings switches stay in sync.
- Autonomous backend package (backend/*.gs, Apps Script) written and
  syntax-checked; awaits owner authorisation + cutover tests (SETUP.md).
- Processor instructions updated for Action=Chat + reminder firing.
