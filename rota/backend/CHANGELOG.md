# Changelog

## 2026-12-25-duty-engine-shadow-1
- DutyEngine.gs: deterministic port of processor-body.txt as a pure
  planner (planDutyAction_) + executor (applyDutyPlan_). Covers
  Done/Passed/Undo/Menu/Remind (one-per-day dedupe)/Rate/BillPaid/
  Forgot/Reschedule/Admin/Email/DeleteAccount/Reward, scores,
  activity/Notes rows, past-duty guard, away-makeup effective queue.
- SHADOW MODE: CONFIG.cutover stays false; Main.gs logs would-apply
  ops (DutyEngineShadow) and writes nothing for duty actions. Muse
  processor remains applier. Cutover only after zero shadow diffs
  over several days + owner approval.
- Duties.gs Tracker schema corrected to live order (B/C groceries,
  D-I menu, K/L bathroom, M Monday, N date override); currentWeek_
  now uses effective persons.
- Tests: test-duty-engine.js 13/13; replay of 93 historical duty
  actions against current Tracker snapshot: 0 errors, 0 unknown.

## 2026-12-25-flat-production-1
- Reel production checklist applied sensibly (see PRODUCTION.md):
  debounce/throttle helpers, chat-search debounce, refresh in-flight
  dedupe + latency measure, WebP photo upload (JPEG fallback), chat
  burst rate-limit, cleanText input sanitising, client error log +
  Settings App health, Settings backup/export JSON, SW stale-while-
  revalidate static assets, media aspect-ratio layout-shift guard,
  cache first-paint. Argon2/RBAC/SQL/Redis/Brotli/scaling documented
  not-applicable with equivalents and triggers.

## 2026-12-25-flat-keyboard-audit-2
- Visual audit 48 screenshots fixes: Admin gate 320px row overflow,
  History tabs overlap/count clip 320px, History Changes card text
  escape (nowrap date/tag), announcement composer scroll-into-view +
  label state, festival ghost back-arrow on sub-screens, bottom-nav
  active state Settings/Swap/Admin/Contacts = Profile, chat header
  wrap, History menu "Wed: Wed:" duplicate, swap accept null guard.

## 2026-12-25-flat-keyboard-audit-1
- Device-keyboard WhatsApp-like fix Android+iOS: interactive-widget
  resizes-content, chat shell follows visualViewport top+height,
  composer anchored to visual-viewport bottom (nav offset when closed,
  flush above keyboard when open), baseline full-height keyboard
  detection, body scroll-lock chat only, messages own scroll
  overscroll-contain, nav hidden keyboard open, no window scroll jump.
- Deep audit fixes: Share handler one-time (was leaking/multi-fire,
  dead without tour), chat jump-to-latest scrolls message container
  (was dead + listener leak), duplicate Change-date box wrong-date
  risk + double-send guard, bot action JSON parse guards, chat media
  URL scheme whitelist, nav quick-menu click retry, CSS.escape
  fallback, premium polish (left-aligned intros, compact notification
  banner, greeting wrap, 44px targets).

## 2026-12-24-flat-firebase-1
- Firebase project `flat-rota-ac441` public web config + Web Push
  public key wired into `PUSH_CONFIG` (rota/index.html). App now
  captures an FCM registration token via Firebase Messaging getToken
  (lazy SDK load, raw Web Push endpoint fallback) and sends
  token/endpoint + per-type prefs via Action=PushSubscribe, matching
  backend Notifications.gs FCM HTTP v1 send. Service worker parses
  both plain and FCM payload shapes. Delivery still needs the
  service-account secret in Apps Script Script Properties and phone
  notification permission; no secret in repo.

# Flat Rota Changelog

## 2026-12-24-flat-bugfix-1
- Yash video fixes: sheet chat time parsed as IST wall time (new
  messages no longer sort above older bot messages), opaque nav/
  composer (no ghosting), no shrink/collapse/drag layout shifts,
  no full chat re-render/animation on poll, horizontal overflow
  clipped, suggestion pills swipe horizontally, iOS long-press no
  longer selects/copies (action menu: Reply/Copy/Delete), composer
  plain text with enterkeyhint=send, search inputs plain text.
- Delete own message (Admin any): confirm popup, Undo toast,
  tombstone payload type=delete removes it for all profiles.
- Platform rule: check Android AND iOS every batch (see
  ARCHITECTURE.md platform checklist).

## 2026-12-24-flat-nav-1
- Navigation module (reel: 10 app navigations), feature-flagged
  (Settings > Floating pill navigation, off = old flat bar):
  floating pill tab bar with sliding indicator + animated icons,
  shrinks on scroll down / expands on scroll up, swipe sideways
  between tabs (edge resistance, chat/horizontal controls excluded),
  hold a tab for shortcuts, swipe up on bar grows into quick menu
  with search at the bottom, push-over drawer, collapsing greeting
  title, swipe-right back in sub-panels + drawer swipe-to-close.
- Notification permission: browser asks directly on first open
  (Android/Chrome + iPhone Home-Screen app), no double-asking.
  If not allowed, polite banner once/day: "Please allow
  notifications so you get all app alerts" + Allow button; hard-denied
  shows exact browser/iPhone Settings steps. iPhone Safari tab gets
  Add to Home Screen guidance card. "Facebook-like" wording removed.
- Fix: Food tab from chat/profile now keeps Food highlighted.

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

## 2026-12-24-flat-bugfix-2
- One message action menu only (unique per-message identity; identical
  same-minute messages no longer share a menu), outside-tap/scroll/tab/
  keyboard/Escape close, single-row reaction bar, bot card presentation,
  History segmented/label overflow, sound unlock+volume+Test sound,
  tour never stacks over approval popup, swipe crash guard.
- Leave/delete-account: left_<person> setting, future duties reassigned
  by processor/backend to next available, announcement/reminders/push
  off, picker/member row show Left, Admin restore. History/chat/ratings stay.
- Full audit gate: 67/67 audit checks and menu regression suite across
  Android/iOS, light/dark, 320/360/390 and four profiles. Audit-found
  fixes included hold-tab flag swallowing the next tab tap, toast Undo
  pointer-events, pending-reaction shield against poll wipe, composer
  focus-restore closing the menu, date-pill/jump-button overlap, and
  320px greeting truncation.
- 19 Dec findings: verified against current code; bulk minimal fixes
  applied for presentation, inputs, tour/deep links, menu/dish-request/
  announcement editors, groceries Remind, share button, kitchen tile,
  History menu record and related items. Remaining larger logic items
  are reported honestly rather than claimed fixed.
- Backend preparation: email removed from backend reminders, Email.gs
  is a no-op guard, setup creates PushSubscriptions, PushSubscribe is
  captured pre-cutover, SETUP.md has exact Apps Script/Firebase steps,
  rollback and cutover gates. Backend/Firebase are not claimed live
  until browser setup and device tests pass.
- Media expiry note added in chat settings. Manifest PNG entries
  removed because binary PNGs cannot be deployed by the UTF-8 snapshot
  route; SVG icon remains and Apple touch icon is embedded.

## 2026-12-24-flat-partial-1
- Remaining 69-findings partial batch: dish-request eligibility/echo, reward dedupe, shift ordering, History averages by duty date, kitchen on Swap page + same-day callouts, Food heading/back-to-today, clear-away empty state, Save-name hint/disable, pre-app attendance wording, menu-first order, date bounds/name attrs, editor labels/save-disable, empty dish placeholders, rem/44px targets, small-phone compaction, Updated stamp, skip link/aria, parallel sheet loads + cache, month name/away range, week-strip Sunday duty marker, dish normalisation, Home swap preselect, swap warnings, duplicate-action reduction.

## 2026-12-24-flat-premium-1
- Premium settings redesign: chat settings grouped/labelled (Sound, FlatRota Bot, Media, Notifications, Appearance, Reminders) with icons, opaque sheet, close button; main Settings/Profile/Admin sections as grouped cards; smaller pine/cream toggles (fixed 44px min-height making them giant circles), premium pine/gold buttons and segmented controls.
- Glitch root cause: every toggle re-created the settings sheet and re-rendered chat (ghost/double layers, scroll jump). Toggles/segments now update in place; sheets/modals/drawer opaque isolated, no backdrop blur compositing.
- Bot direct actions: change name opens name editor focused; sound/wallpaper/notifications/theme/media/reminders open exact section, no steps text.

## 2026-12-24-flat-bot-1
- Bot history intent: "Mujhse pehle kisne bathroom saaf kia tha" and
  Hinglish/English past variants (pehle/pichli baar/last time/kisne/
  who did/history) now answer the previous Done duty + next turn for
  bathroom/groceries/kitchen/menu from live data; upcoming intent
  (next/agli/kab/baari) unchanged; jokes/sarcasm handled; unknown
  questions get clarifying chips, never a wrong answer. Intent matrix
  test-bot-matrix.js (48 cases x iOS/Android).
- Instant chat transport: Firestore `flatRotaChat` listener primary
  (<~2s to other phones), Sheet bridge backup/sync, id dedupe,
  offline queue + persistence, 3s poll fallback. Needs one-time
  Firestore database + rules publish in Firebase console (free);
  see SETUP.md section E and firestore.rules security note.

## 2026-12-24-flat-bot-2
- Real-failure fixes: "Setiing option for menu" opens menu editor
  directly; "how to delete profile" opens delete-account confirm
  directly. Typo tolerance + synonym groups + fuzzy matching.
- General bot understanding (NLP.js approach implemented locally,
  see BOT-NLP.md): intent classifier, entity extraction, confidence
  threshold with clarifying chips. Library not bundled (111KB+
  English model, no Hinglish) — documented honestly.
- Bot replies only when @flatrota is mentioned; auto-join off by
  default (one-time reset, re-enable in chat settings).
- Tone mostly normal/helpful; humour only sometimes where it fits;
  no repeated openers. Settings/delete/help are straight.
- Long-press menu compact premium pill: only Reply / Copy / Delete
  (own) + reaction bar. Save/Info/Ask bot/Pin removed from menu.
