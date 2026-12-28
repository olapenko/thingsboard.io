# Private Cloud status page, reskinned

**This prototype needs integration.** The status page does not ship from this site: a Cloudflare worker
serves it as one HTML file and two JSON files. Nothing here reaches customers until the worker takes it.

| File | What it is |
| --- | --- |
| `index.html` | **The primary version: one page, 90 days, a bar per day.** Self-contained: styles, script and logo inline, as the live page is |
| `outages.js`, `outages.css` | **An add-on for `index.html`, not part of it:** one entry per outage, its report in a window, planned maintenance. The lab puts them into the page |
| `layouts.css` | **For the lab only:** three layouts of the incident list that were not chosen |
| `ranges.html` | The same page with the live page's 30, 60 or 90 days, kept to compare. A copy as it was on 22 December: later changes go to `index.html` only |
| `tabs.html` | The same design with the live page's two tabs, kept to compare |
| `favicon.svg` | The site's favicon, for the worker's `/favicon.svg` |
| `before/` | The page as the worker served it on 22 December 2026 |
| `data/` | Its two answers from the same moment, and `reports.json`, which is made up; for the lab |

The name, host and IP address in `before/` and `data/` are placeholders; the measurements and the
incidents are the QA instance's own. To see it, run the lab and open `/internal/status-page/`. The stage
(`src/pages/internal/status-page/_stage.ts`) moves the saved data to today and makes the other states.

## What the integration needs

1. **The template.** The instance's name stands in two places, `<title>` ("ACME status") and `.brand-copy` ("ACME").
2. **No change to the data.** The page reads the same `/live.json` and `/archive.json?v=`, schema version 3.
   Loading, refreshing, staleness and merging are the live page's own code.
3. **Fonts.** The site's face is Ubuntu, and the worker's policy blocks every font. To have it, serve
   `/fonts/ubuntu-400.woff2`, `-500` and `-700` (from `@fontsource/ubuntu`, about 95 KB together) and add
   `font-src 'self'`. Without that the page falls back to the system font and still works.
4. **The favicon**, from this folder.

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
  Three other layouts, grey day sections with separate tiles, the same with the day joined, and one card, stay in the
  lab's "Incidents" switch. Their styles are in `layouts.css`, not in the page.
- **The customer's name leads the page**, with "Private Cloud status" in small type above it and the ThingsBoard logo on
  the right; a phone shows only the logo's symbol. The header has no bar, and the banner's title is smaller than the name.
- **The theme switch is in the footer**, with the same three choices as on thingsboard.io: System, Light and Dark. System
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
- **A service is one label: an icon, its name, and a word only when it is not up** ("MQTT", "Degraded").
  The same on a phone and on a wide screen, and no column of pills saying "Up". Pointing at the name, or tapping
  it, lists every check as label, result and detail: "IP address", "Down", the address. A component's tooltip says
  how many replicas are ready.
- **Two sets of words, never mixed.** A service has one of the legend's five statuses, in its row as in the banner, the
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
- They have, we do not: "Subscribe to updates" on all five; incidents written by a person, with a title and what
  was affected (GitHub, OpenAI, Claude, Particle); planned maintenance (Cloudflare, Particle).
- OpenAI's tooltip on a bad day names the incidents of that day. Ours now does too.
- Where the status of one service stands: icon before the name on OpenAI and Cloudflare; the word "Operational" at
  the far right on Claude, Cloudflare and Particle; an icon at the far right and "Normal" under the name on GitHub.
  OpenAI shows no word at all. Ours has the icon before the name, and the uptime at the far right.
- One bar is one day on Claude, OpenAI, Cloudflare and Particle, and now on ours.
- We have, they do not: the current result of every check, down to the address.

## Data for the reports

`data/reports.json` holds what the checks cannot know, as a person would write it: a title, what people noticed, the
cause, what was done, and updates while it lasted. It also has one planned and one finished maintenance window.
**All of it is made up**; only the times and the failing checks come from the saved incidents. A report covers a
whole outage: the 286 incidents are about 50 outages, each seen by several checks. Ten outages have a report, the
others do not, as would happen in real life.

`index.html` does not read it. `live.json` and `archive.json` are unchanged.

## The version with outages and reports

In the lab as "Outages with reports": `index.html` with `outages.js` and `outages.css` put into it, so the services
above the list are always the same as in the primary version.

- **One entry per outage.** Failures no more than 5 minutes apart are one outage: 286 incidents become 51 entries. The
  closest two that are really apart are 12 minutes from each other, so the exact limit hardly matters.
- **Every outage has a number** that never changes, and `#incident-51` in the address opens it. A link can go into a
  ticket.
- **An entry** has its title, its services and the cause, or the latest update while it lasts. Without a report the
  services are its title. More than three services become "9 of 11 services".
- **An entry opens in a window**, a sheet from the bottom on a phone: cause, impact, follow-up, updates with the newest
  first, and every failure with its own status and duration. Back, Escape, the cross and a click beside it all close it
  and return to the entry. An outage without a report says so and still lists what failed.
- **Planned maintenance** stands above the services until it is over, then goes into the list. It is not counted as an
  incident.
- If the extra file is late or missing, the page works as `index.html` does.

### What the worker would have to do

The page does not group anything itself. It reads one more file, `/outages.json`:

```
{
  "outages": [{
    "id": 51, "severity": "disruption", "startTs": 0, "endTs": 0,
    "incidents": [{ "check": "mqtt", "source": "probe", "severity": "degraded", "startTs": 0, "endTs": 0 }],
    "report": { "title": "", "impact": "", "cause": "", "followUp": "", "updates": [{ "ts": 0, "status": "resolved", "text": "" }] }
  }],
  "maintenance": [{ "id": "", "title": "", "text": "", "startTs": 0, "endTs": 0, "checks": [{ "check": "login", "source": "probe" }] }]
}
```

`endTs` is `null` while something is still going on; `report` is `null` when nobody wrote one. The worker groups the
failures, gives the numbers and **keeps** them: an outage has to have the same number after the ones before it leave the
90 days. The lab counts from 1 only because its data never changes (`outagesOf` in `_stage.ts` shows the rule). Somebody
also has to write the reports, and they have to be kept somewhere.

## The version for ThingsBoard Cloud

In the lab as "ThingsBoard Cloud". The page is public, so it is a page of the site: the site's bar, menu and footer around
the same status content. The lab takes that content from `index.html` (`cloudParts` in `_stage.ts`), so the two stay equal.

- **The header names the product**, "ThingsBoard Cloud status", because there is no customer to name. Under it is the
  region's address, a link to the platform.
- **A switch between North America and Europe**, each with an address of its own, because the two can fail apart from each
  other. In the lab a picked state is North America's and Europe stays operational.
- **The theme switch is the one in the site's footer**, so the page has none.
- **"Cloud status" in the footer's bottom row leads here**, on every page and in the docs. In this build it opens the lab's
  page (`FOOTER_STATUS` in `src/data/footer-map.ts`); the link needs the public address before it ships. Main has a newer
  footer, so it goes in there again.

To ship it, the content becomes a component of this site and reads its data from the worker, one address per region, which
has to allow requests from thingsboard.io. Its tooltip has to keep clear of the site's bar, which stays on screen. The site
does not run on the Cloud servers, so the page stays up when they are down. The bar's announcement strip still shows above
an outage; leaving it out on this page needs a setting it does not have.

## Weak points

From a review of the code on 22 December 2026.

1. **The outages come in a file of their own.** It arrives after the page is drawn, so the list and the maintenance notice
   can appear a moment late and move what is under them. It is also refreshed apart from the status, so for up to half a
   minute the banner and the list can disagree. If this version is taken, put finished outages into `archive.json` and
   the current one, with the maintenance, into `live.json`, and drop `/outages.json`.
2. **The add-on replaces three functions of the page** (`renderIncidents`, `renderServices`, `render`). That keeps two
   versions apart in the lab and is no way to ship: if chosen, its code goes into `index.html`.
3. **There are no automated tests.** Adding samples up by day, the month views and the uptime figures are what a customer
   could dispute, and they were checked by scripts that are not kept here. The worker's repository should test them.
4. **`ranges.html` and `tabs.html` are whole copies**, about 1,200 lines each, and get none of the later fixes. Delete
   them, `layouts.css` and the "Incidents" switch once nobody compares any more.
5. **Days and staleness follow the reader's clock**, as on the live page. A clock that is wrong by hours shows "stale" or
   an empty last bar.

## Open questions

Reviewed on 28 December 2026. Not asked yet. The ones marked **blocks** change what gets built.

For whoever owns the task (Volodymyr Babak):

1. **How does a customer reach the page?** (blocks) The task does not say. A link inside the platform is not enough:
   when the platform is down, so is the link.
2. **Should it open without a login?** (blocks) It does today, and its tooltips show server addresses.
3. **Do we want outages with reports?** (blocks) If so, who writes them, how soon after an outage, and who announces
   planned maintenance?
4. **Does our uptime match the SLA's?** Private Cloud has one in its contracts: 99.9% on Launch and Growth, 99.95% on Scale
   and Enterprise (Trust Center on main; the formula and exclusions are in the Private Cloud SLA). Does planned
   maintenance count, and is cutting instead of rounding right? 99.996% reads 99.99% here, so "100%" means no failed check.
   ThingsBoard Cloud has no published commitment.
5. **Should a failure of under a second count?** On the QA instance 189 of the 286 failures were that short, and each one
   colours its whole day. About two thirds of the coloured bars have nothing longer behind them. Showing them is honest, and it
   makes a healthy service look shaky.
6. **What should a customer be able to do from the page during an outage?** All five pages we compared with let people
   subscribe to updates; a link to support would help too.
7. **Should ThingsBoard Cloud have the same page, public and linked from the website?** Proposed by Oleksii, since the
   site sells Cloud. The pricing FAQ (`src/data/pricing/faq/tb-cloud.ts`) already says a status page is in progress. To
   settle: who owns it, whether Cloud is measured the same way, and one page or one per region. This page does not wait
   for the answer.

For the worker's team (Andrii Ponomarov):

1. **Where is the worker's code, and who puts the page in?** (blocks) We did not find the repository.
2. **Can the status system group failures into outages,** give each a number that never changes, and store reports and
   maintenance? (blocks the version with outages) See "What the worker would have to do".
3. **Whose overall status counts?** The page works it out from the checks it shows, so it always agrees with them.
   `live.json` has its own `overall`; the two should use one rule.
4. **When one check of a service is silent and the others are up, is the service operational?** We say yes and show "No
   data" only in the tooltip. The live page shows it in the row.
5. **Is every incident in `live.json` still going on?** We show them all as "Ongoing" and take the archive as closed.
6. **Can the worker serve three font files** and allow them in its policy? Without them the page uses the system font.
7. **Will there be new checks?** One that `SERVICES` does not list shows its own name, under "Other".

## Not solved here

- **In `index.html` one outage reads as many incidents, and none says why.** The version with outages solves both, once the
  worker groups them and someone writes the reports.
