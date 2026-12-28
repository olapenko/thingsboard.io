# The status page, reskinned

For Private Cloud, with a version for ThingsBoard Cloud (its own section below).

**This prototype needs integration.** The status page does not ship from this site: a Cloudflare worker
serves it as one HTML file and two JSON files. Nothing here reaches customers until the worker takes it.

| File | What it is |
| --- | --- |
| `index.html` | **The primary version: one page, 90 days, a bar per day, an entry per outage.** Self-contained: styles, script and logo inline, as the live page is |
| `favicon.svg` | The site's favicon, for the worker's `/favicon.svg` |
| `regions.js` | The other region's status in the switch; only on the ThingsBoard Cloud version |
| `data/` | Its two answers from the same moment, and `reports.json`, which is made up; for the lab |

"The live page" below is the one the worker serves today. A copy from 22 December 2026 was in `before/` and is in the
history, at `f20ef8f89`. The name, host and IP address in `data/` are placeholders; the measurements and the incidents are
the QA instance's own. To see it, run the lab and open `/internal/status-page/`. The stage
(`src/pages/internal/status-page/_stage.ts`) moves the saved data to today and makes the other states.

## What the integration needs

1. **The template.** The instance's name stands in two places, `<title>` ("ACME status") and `.brand-copy` ("ACME").
2. **Outages, reports and maintenance in the data**, see "What the worker would have to do". Until then the page works on
   today's `/live.json` and `/archive.json?v=`, schema version 3, with a line per failed check.
   Loading, refreshing, staleness and merging are the live page's own code.
3. **Fonts.** The site's face is Ubuntu, and the worker's policy blocks every font. To have it, serve
   `/fonts/ubuntu-400.woff2`, `-500` and `-700` (from `@fontsource/ubuntu`, about 95 KB together) and add
   `font-src 'self'`. Without that the page falls back to the system font and still works.
4. **The favicon**, from this folder.
5. **Search engines.** The live page tells them nothing: no `robots` tag, no `X-Robots-Tag` header, and `/robots.txt` is a
   404 (28 December 2026), so a customer's page can be found by name. `index.html` now has `noindex`. The worker should
   send the header too, for the JSON files.

## What changed for the reader

- **One page instead of two tabs.** One status for the whole environment opens it and names what is affected.
- **One row per service:** its name, its state now, its bars and its figure. The live page lists every service
  twice, once for its state and once for its bars.
- **One list of incidents** for endpoints and components, so a cause stands next to its effects. It opens in
  the page, about 20 at a time, instead of in a window over it. It always stops at the end of a day.
- **Every time is in UTC** and says so: the bars are counted in UTC days, so a second clock made one incident read as two.
- The number of incidents and the time zone are in the list's header; "Show … older incidents" is a button across
  the full width under the last day.
- **The list has no card** (chosen on 22 December): a day's incidents run together and a thin line separates the days.
  Three other layouts were compared and dropped. Their styles are in the history, as `layouts.css` in `21b29c113`.
- **The customer's name leads the page**, with "Private Cloud status" in small type above it and the ThingsBoard logo on
  the right; a phone shows only the logo's symbol. The header has no bar, and the banner's title is smaller than the name.
- **The footer says that the page updates automatically**, so nobody has to reload it during an outage. It names no
  interval: the page asks every 30 seconds, but each check runs only about once a minute.
- **The theme switch stays in the footer** (moving it to the top was considered and declined on 28 December: the page follows
  the system, so few people need it), with the same three choices as on thingsboard.io: System, Light and Dark. System
  is the default and follows the device while the page is open.
- **The time of the last update is in the banner**, with its date, level with the title; on a phone it is under the text. It
  is the time of the data, `generatedAt`, not of the page load, so it also says how old stale data is.
- **The banner is a white card** with a 4px ribbon in the status's colour on its left side. That side is square, so the
  ribbon runs straight; the right side is rounded like the cards below.
- **The services named in the banner are links** to their rows: a faint underline, stronger on hover, never a
  colour of their own. The page scrolls there and marks the row for a moment. `#service-<key>` in the address does
  the same, so a link to one service can be sent to someone.
- Services are grouped as Platform, Transports, Integrations and Components. Where an endpoint stands alone it
  keeps its full name ("CoAP transport"), because CoAP is in two groups.
- **A service is one label: an icon and its name.** The word for a status that is not up ("MQTT", "Degraded") stood
  beside it until 28 December; the team asked to drop it, because the icon already says there is a problem. The same on a
  phone and on a wide screen. Pointing at the icon or the name, or tapping it, lists every check as label, result and
  detail: "IP", "Down", the address. A component's tooltip says how many replicas are ready.
- **A tooltip of a service in trouble opens with the status, by name and icon, since when and for how long.** Disruption
  and Unavailable are the same failure, every check down: it is Unavailable after 2 minutes. The time comes from the open
  incident with the same severity in `live.json`; without one there is only the name.
- **"Up" is green and "Down" is red**, always: a check has nothing between them. How bad it is for the service is said in
  its row by the icon, and by the same icon with its name on the tooltip's first line. "0 of 6" replicas is red too, "5 of
  6" yellow.
- **Two sets of words, never mixed.** A service has one of the legend's five statuses, in its tooltip as in the banner, the
  bars and the incidents: Operational, Degraded, Disruption, Unavailable, No data. A single check, seen only in a
  tooltip, is "Up" or "Down". When one check of several is silent and the rest are up, the service
  still counts as operational and only its tooltip says "No data". The live page shows that in the row, so this is
  a choice of ours, to confirm with whoever owns the checks.
- **There is one tooltip for the whole page**, placed on `<body>` and filled when it opens. It used to be one per bar,
  about 1,300 of them, each inside the bar it described: the bar's hover fade showed through it, and two could be
  open at once. It does not fade, repeat the name under the pointer, or mark what is fine with an icon.
- **A coloured bar's tooltip lists the incidents behind it**, newest first: time, severity and how long. Its times are
  in UTC, like every time on the page.
- Each status has its own outline: circle, triangle, diamond, square. They can be told apart in grey and at 16px; before
  28 December three of the four were circles. A colour means the same thing everywhere. The legend is one line; each
  status explains itself on hover, focus or tap.
- **One bar is always one UTC day.** A wide screen has the last 90; the switch between 30, 60 and 90 days is gone. A day
  takes the worst status it had. The page adds the samples up by date itself, and the figures are the same as the live
  page's.
- **Between 641 and 960px the bars have a line of their own**, under the name and the figure. On one line ninety of them
  would be 2px each. This way the days and the figures are the same as on a wide screen, at the cost of a longer card.
  Showing 60 days there was tried on 28 December and dropped: the uptime then changed with the width of the window.
- **A phone shows a month at a time**, because ninety bars are too thin to read or touch there. It opens with the last 30
  days; arrows lead to the two calendar months before. The month that has just ended is whole, though the first view had
  some of its days. The figures are for the month on screen. The ninety days can begin a day or two into the oldest month;
  its scale then says from when.
- **The scale is on the card's first line**, right above the bars, on a phone too. Under eleven rows it was easy to miss.
  On a wide screen the same line names the figures, "Uptime". Up to 960px they are not a column, and the word on every
  row would be too much, so there they go without a name. "One bar per day" stands beside "Services".
- **The groups have names and no descriptions.** Engineers read this page, and "Transports" needs no explaining to them.
- **On a phone the card runs edge to edge**, from 640px down, where a row puts its bars under its name. The bars keep
  their padding and line up with the rest of the page. The strip is read as a whole: touch it, slide, and a bubble names
  the day. The picked bar keeps its colour and stands taller while the others fade. Tapping the service's name opens the
  same tooltip as on a wide screen.
- The WebSocket check is called "Live updates", short enough to stay on one line everywhere.
- The live page's `#endpoints` and `#components` links still open the page; there is nothing left to switch.

## Compared with other status pages

Looked at on 22 Dec 2026: GitHub, OpenAI, Claude, Cloudflare, Particle (IoT).

- The same as ours: one overall status on top of all five; uptime bars with a figure per service (OpenAI, Claude,
  Particle).
- They have, we do not: "Subscribe to updates" on all five.
- They had, and ours now has too: incidents written by a person, with a title and what was affected (GitHub, OpenAI,
  Claude, Particle); planned maintenance (Cloudflare, Particle).
- OpenAI's tooltip on a bad day names the incidents of that day. Ours now does too.
- Where the status of one service stands: icon before the name on OpenAI and Cloudflare; the word "Operational" at
  the far right on Claude, Cloudflare and Particle; an icon at the far right and "Normal" under the name on GitHub.
  OpenAI shows no word at all. Ours has the icon before the name, and the uptime at the far right.
- One bar is one day on Claude, OpenAI, Cloudflare and Particle, and now on ours.
- We have, they do not: the current result of every check, down to the address.

## Data for the reports

`data/reports.json` holds what the checks cannot know, as a person would write it: a title, what people noticed, the
cause, what was done, and updates while it lasted. It also has incidents added by hand, and one finished and one planned
maintenance window. **All of it is made up**; only the times and the failing checks of the numbered reports come from the
saved incidents. Ten of the 51 outages have a report, the others do not, as would happen in real life.

The page does not read this file. The lab puts it into its `live.json` and `archive.json`, as the worker would; the two
saved files in `data/` stay as they came.

## Outages, reports and maintenance

Part of the primary version since 28 December 2026, when it was settled that the Private Cloud team adds maintenance
notices and incidents by hand. "One line per check" in the lab is the same file with today's data.

- **One entry per outage.** Failures no more than 5 minutes apart are one outage: 286 incidents become 51 entries. The
  closest two that are really apart are 12 minutes from each other, so the exact limit hardly matters.
- **Found by the checks or added by hand, in one list.** An incident written by hand takes in the automatic ones of the same
  time, so nothing is listed twice. It can also be about something no check looks at; its window says that the bars do
  not show it.
- **Every outage has a number** that never changes, and `#incident-51` in the address opens it. A link can go into a
  ticket.
- **An entry** has its title, its services and the cause, or the latest update while it lasts. Without a report its
  severity is the title, "Disruption", and the services stay in the grey line. More than three become "9 of 11 services".
  It says when the outage began and how long it took; the end and the seconds are in its window, because a whole range
  beside the title squeezed it on a tablet.
- **"Copy link" in the window** copies the address of that incident, without anything after "?". On a phone it is an icon.
- **An entry opens in a window**, a sheet from the bottom on a phone: cause, impact, follow-up, updates with the newest
  first, and every failure with its own status and duration. Labels and chips share one column, so all the words start on
  one line. An update's chip says how far the work is: grey while nobody knows why (Investigating), blue once they do
  (Identified, Monitoring), green when it is over (Resolved). Yellow, orange and red only ever say how bad an outage is.
  An outage that is not over has a dot and "Ongoing" in that colour. Back, Escape, the cross and a click beside it all
  close it and return to the entry. An outage without a report says so and still lists what failed.
- **The banner follows what people write.** An open incident added by hand keeps it from saying "All systems operational"
  while the checks see nothing. When there is a report, the banner has a button, "View incident", apart from the links to
  the services. Closing the window returns to that button.
- **While the page loads there is no banner either.** A grey outline of the page stands in for it, after 0.4 seconds, so a
  quick answer never shows it. It has no words or status colours, and a screen reader hears "Loading status…".
- **When nothing could be loaded there is no banner.** The banner is for the platform's status, and a failed load says
  nothing about it: a plain message on the page, with a button. The page also tries again by itself every 30 seconds.
- **Planned maintenance** stands above the services until it starts. While it lasts, the banner says "Maintenance in
  progress" and until when, as long as only the services it names are down; anything else that fails is an outage as
  usual. Afterwards it goes into the list, and is not counted as an incident.

### What the worker would have to do

`archive.json` gets the finished outages and maintenance, `live.json` the open ones and the maintenance still to come or
under way. Both have the same two fields:

```
"outages": [{
  "id": 51, "severity": "disruption", "startTs": 0, "endTs": 0,
  "incidents": [{ "check": "mqtt", "source": "probe", "severity": "degraded", "startTs": 0, "endTs": 0 }],
  "checks": [{ "check": "tb-web-report", "source": "component" }],
  "report": { "title": "", "impact": "", "cause": "", "followUp": "", "updates": [{ "ts": 0, "status": "resolved", "text": "" }] }
}],
"maintenance": [{ "id": "", "title": "", "text": "", "startTs": 0, "endTs": 0, "checks": [{ "check": "login", "source": "probe" }] }]
```

- `endTs` is `null` while something is still going on. `report` is `null` when nobody wrote one. `incidents` are the failed
  checks, none if only a person noticed. `checks` are the services a person named, and can be left out.
- The worker groups the failures, gives the numbers and **keeps** them: an outage has to have the same number after the
  ones before it leave the 90 days. `written` in `_stage.ts` shows the rules; the lab counts from 1 only because its data
  never changes.
- A failure during planned maintenance, of a service it names, belongs to the maintenance and is no outage.
- An edited report changes `archiveVersion`, or open pages do not fetch it.
- **The team needs a place to write**, and the reports a place to be kept. Neither exists as far as we know.

## The version for ThingsBoard Cloud

In the lab under "Product". The page is public, so it is a page of the site: the site's bar, menu and footer around
the same status content. The lab takes that content from `index.html` (`cloudParts` in `_stage.ts`), so the two stay equal.

- **The header names the product**, "ThingsBoard Cloud status" with the Cloud mark, because there is no customer to name.
  Under it is the region's address, a link to the platform.
- **A switch between North America and Europe**, each with an address of its own, because the two can fail apart from each
  other. In the lab a picked state is North America's and Europe stays operational, except in "Europe is down".
- **The region that is not open shows its status in the switch**, as an icon with a tooltip, so that trouble there is seen
  from here. The open one has the banner. The page reads the other region's `live.json` too, every 30 seconds, and puts it
  through the same rules as its own (`regions.js`).
- **The theme switch is the one in the site's footer**, so the page has none.
- **Its addresses are Cloud's own, and only names our docs already publish**: `thingsboard.cloud`, `mqtt.`, `coap.` and
  `int.`, with `eu.` for Europe. Which check uses which name is a placeholder (`CLOUD_ENDPOINTS` in `_stage.ts`).
- **No IP addresses, cluster name or numbers of replicas.** They are left out of the data and not only of the page, because
  anyone can open `live.json`. Without the numbers a component says "All", "Some" or "None". The IP addresses are no
  secret, DNS gives them out, but they can change and no customer should connect to one.
- **The history is the QA instance's**, so the uptime figures are not Cloud's.
- **"Cloud status" in the footer's bottom row leads here**, on every page and in the docs. In this build it opens the lab's
  page (`FOOTER_STATUS` in `src/data/footer-map.ts`); the link needs the public address before it ships. Main has a newer
  footer, so it goes in there again.

To ship it, the content becomes a component of this site and reads its data from the worker, one address per region, each of which
has to allow requests from thingsboard.io. Its tooltip has to keep clear of the site's bar, which stays on screen. The site
does not run on the Cloud servers, so the page stays up when they are down. The bar's announcement strip still shows above
an outage; leaving it out on this page needs a setting it does not have.

What it needs that the Private Cloud page does not:

1. **Somebody has to measure Cloud.** We do not know that anything does, and there is no `status.thingsboard.cloud`.
2. **A public cut of the data**, made by the worker, as above.
3. **Permission for thingsboard.io to read it.** The worker sends no `Access-Control-Allow-Origin` today.
4. **A cache in front of it.** `live.json` is `no-store`, so every open page asks the worker every 30 seconds. A public page
   is busiest during an outage; 15 to 30 seconds of shared cache would hold that.
5. **LwM2M.** Cloud has `lwm2m.thingsboard.cloud`, and the QA instance has no check for it. The page knows the name.
6. **A way in that does not depend on this site.** The page is on thingsboard.io, so if the site is down, so is the page.

## Weak points

From a review of the code on 22 December 2026.

1. **There are no automated tests.** Adding samples up by day, the month views and the uptime figures are what a customer
   could dispute, and they were checked by scripts that are not kept here. The worker's repository should test them.
2. **Days and staleness follow the reader's clock**, as on the live page. A clock that is wrong by hours says that the data
   is out of date, or shows an empty last bar.

## Open questions

Reviewed on 28 December 2026. The ones marked **blocks** change what gets built.

Settled on 28 December 2026: each customer has a page of its own that does not depend on their cluster, and gets the link
during onboarding; it opens without a login, which may come later for those who ask; the team adds maintenance and
incidents by hand; a ThingsBoard Cloud page is wanted, but it is not part of this task and is waiting for metrics to show.

For whoever owns the task:

1. **Does an incident added by hand count in the uptime?** Now it does not, and the bars stay green for that day.
2. **Does our uptime match the SLA's?** Private Cloud has one in its contracts: 99.9% on Launch and Growth, 99.95% on Scale
   and Enterprise (Trust Center on main; the formula and exclusions are in the Private Cloud SLA). Does planned
   maintenance count, and is cutting instead of rounding right? 99.996% reads 99.99% here, so "100%" means no failed check.
   ThingsBoard Cloud has no published commitment.
3. **Should a single failed check count?** On the QA instance 189 of the 286 failures were one check, with the same start
   and end, and each one colours its whole day. Checks run about once a minute, so the real length is unknown. About two
   thirds of the coloured bars have nothing longer behind them. Showing them is honest, and it makes a healthy service
   look shaky.
4. **Should the page have a link to support?** Somebody who opens it during an outage has nothing to do there but read.
   Subscribing to updates is under "Proposals for later".

For the worker's team:

1. **Where is the worker's code, and who puts the page in?** (blocks) We did not find the repository.
2. **Where do the checks run from?** (blocks) If it is inside the customer's cluster, a complete outage stops the checks
   too: the page keeps its last status for up to 10 minutes and then turns grey, "No current data", and never says
   "Unavailable". Checks from outside also catch DNS, certificate and network failures.
3. **Where will the team write incidents and maintenance, and can the worker group failures,** give each outage a number
   that never changes, and store the reports? (blocks) See "What the worker would have to do".
4. **Whose overall status counts?** The page works it out from the checks it shows, so it always agrees with them.
   `live.json` has its own `overall`; the two should use one rule.
5. **When one check of a service is silent and the others are up, is the service operational?** We say yes and show "No
   data" only in the tooltip. The live page shows it in the row.
6. **Is every incident in `live.json` still going on?** We show them all as "Ongoing" and take the archive as closed.
7. **Can the worker serve three font files** and allow them in its policy? Without them the page uses the system font.
8. **Will there be new checks?** One that `SERVICES` does not list shows its own name, under "Other".

## Proposals for later

Not part of this version, and not asked for yet.

1. **Updates by email.** Nobody opens a status page four days before planned maintenance, and all five pages we compared
   with let people subscribe.
   - No sign-up form: every customer has a page of their own, so the team can collect one or two addresses during
     onboarding, along with giving the link. A form would need confirmation, unsubscribing and storage for personal data.
   - Only what a person writes is sent: planned maintenance, incidents with a report, and their updates. The checks alone
     send nothing. On the QA instance they found 51 outages in 90 days, most under 2 minutes.
   - It needs the place where the team writes incidents and maintenance. If customers already get an email before
     maintenance, a link to the page in it may be enough at first: ask how it is done today.
2. **An RSS feed** of the same news, for customers who want it in Slack. It stores no personal data. On the page it is one
   quiet link, "Get updates", beside "Recent incidents".
   - **There is a draft of both on the page, switched off** (`FLAGS.updates`; the lab's "Get updates" switch turns it on):
     "Get updates" beside "Recent incidents" opens a form with an email, two topics and the feed's address. It shows what a
     form would take, should the team want one after all. It sends nothing (`askForUpdates`), and `/feed.xml` does not
     exist. A real one needs the worker to send a link to confirm, keep the addresses and unsubscribe them.
3. **A login**, for the customers who ask for one.
