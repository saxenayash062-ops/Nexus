# Flat Rota Changelog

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
