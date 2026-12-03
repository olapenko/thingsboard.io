# Visuals for Meet the new AI Assistant

Build captured on: the design prototype (thingsboard/design-ai-2.0 at bb89182, 3 Dec 2026), tenant
administrator, busy scenario, light theme, a 1280 × 800 window at 115 % zoom and 2x (files 2560 × 1600).
115 %, not the guide's 125 %: at 125 % the layout is 1024 px wide, a file opens over the chat instead of
beside it and the docked chat drops under the dashboard (both switch at 1100 px). The menu is compact on
every screen except the AI Assistant page, where the menu item is the point. The files and solution
screens also close the chats list, so the note's table and the design's tabs fit. The release build
(tbqa.cloud) needs a sign-in, so every shot is to be retaken there before the post ships. `capture.mjs`
replays the whole flow; run it against the release build or the prototype again (`node capture.mjs [home
new-chat run tiles solution]`). It swaps the signed-in person for Alex Morgan, a demo user, and turns
the prototype's ThingsBoard CLI flag off, since the CLI is not in this release.

The post follows the five cards of the AI Assistant introduction (design-ai-2.0 docs/30), with real
screens in place of the cards' drawn visuals. One request runs through sections 3–5: the Store 12
freezer is set up in a chat, and the dashboard in section 2 is the one that chat made. Whole screens
carry a ring (`.ring`, placed in % of the image) on the part the text is about. The smaller features
are tiles: fragments cut from the same captures, all shown at one scale (.35 CSS px per source px) so
their text sizes match. The panels behind the shots use the AI identity's palette, for this post only.

| File | What it shows | What matters | Caption (optional) |
|---|---|---|---|
| assistant-page.png | The AI Assistant page on a new chat, full menu, whole screen; ring on AI Assistant in the menu | AI Assistant in the menu, the chats list, the composer and the tasks to start from | |
| home.png | The new Home, menu compact, whole screen: the alarms card and notifications under the greeting; ring on the status line, Ask and Waiting for you | the status line (critical alarms, devices inactive), Ask the AI Assistant, Waiting for you | |
| docked-chat.png | The freezer's dashboard with the chat docked beside it, menu compact, whole screen; ring on the answer | the answer read off the page: door open 4 minutes, 0.9 °C under the line | |
| plan.png | The plan card, cut out | one request, four steps, IoT Hub items, the YOU step | |
| approval.png | The alarm rule's approval card, cut out (taken 1040 high, as the question) | what the rule does, Install or Deny | |
| question.png | The second question card, cut out (taken 1040 high so the composer clears it; the four keys wrap three and one) | options with their meaning, Another key | |
| files.png | The chat with its setup note open beside it, menu compact, chats list closed, whole screen; ring on the note | the file preview, Copy, Download, Edit | |
| solution.png | A LoRaWAN solution at its design step, menu compact, chats list closed, whole screen; rings on the steps and Next: dashboards | assumptions in the chat, the design's steps beside it, Next: dashboards | |
| tile-lookups.png | A folded step line opened (step-open: the seeded Boiler room chat) | what it asked for, what came back, how long it took | |
| tile-changes.png | The docked chat's step lines (docked-open) | each created entity on its own line, with a link | |
| tile-next.png | The Done summary, its toolbar and three suggestions (docked-open) | the suggested next steps as buttons | |
| tile-tab.png | The composer's suggestion row (log: the freezer chat scrolled to its end) | the suggestion and the Tab hint | |
| tile-files.png | The files button and its list (files-list); the bubble's edge and a time under the list painted out | 2 files in this chat | |
| tile-chats.png | The chats list from Search chats to yesterday's solution (log) | Search chats ⌘K, the marks on chats | |

Taken but not used as a whole: question-1, approve-device, hand-over, done, docked-open, files-list, log
and step-open (the last four are cut into tiles).

To check on the release build, or decide, before publishing:

- **Version.** The menu foot reads ThingsBoard v.4.4.1 on every screen with the full menu. The
  release version is not confirmed.
- **People.** The approval card names Dmytro Shvaika as the IoT Hub item's publisher, with 239
  installs, and a notification on Home quotes Anna Kovalenko: prototype seed data. Check both names
  are fine to show, or swap them in `SCRUB`.
- **Auto-approve.** The composer's Auto-approve switch (off) is in most shots, and the plan card shows
  Run with auto-approve. The copy does not mention it, per docs/30.
- **Home.** Notifications on Home read "Devices limit almost reached, 18 of 20 devices in use (90%)" and
  "ThingsBoard 4.4.1 is available": prototype seed text, the first close to a plan limit.
- **Marks on chats.** In the chats list a red diamond marks a chat that failed and an amber dot one
  that needs you; the tile's copy says only that a mark shows one or the other.
- **Get started.** The chats list shows Get started; whether it ships is still a switch in the
  prototype. The copy does not mention it.
- **Files.** The two files are the prototype's sample set (a rule chain and the setup note), not
  files that run wrote. The setup note's table is the one the release should show.
- **Dashboard.** It shows profile "default", while the plan installs the ESP32 Dev Kit V4 profile.
- **Solution.** The footer reads "About 30 s · 40K credits", an estimate the post does not discuss.
- Held back from the copy, per docs/30: simulated devices, live on simulated data, Free plan
  numbers, "about ten minutes".

Replaced since the last delivery: home.png and docked-chat.png (now with the compact menu); new: the six
tiles.
