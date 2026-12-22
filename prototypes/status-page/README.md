# Private Cloud status page, reskinned

**This prototype needs integration.** The status page does not ship from this site: a Cloudflare worker
serves it as one HTML file and two JSON files. Nothing here reaches customers until the worker takes it.

| File | What it is |
| --- | --- |
| `index.html` | The reskin. Self-contained: styles, script and logo inline, as the live page is |
| `favicon.svg` | The site's favicon, for the worker's `/favicon.svg` |
| `before/` | The page as the worker served it on 22 December 2026 |
| `data/` | Its two answers from the same moment, for the lab |

The name, host and IP address in `before/` and `data/` are placeholders; the measurements and the
incidents are the QA instance's own. To see it, run the lab and open `/internal/status-page/`. The stage
(`src/pages/internal/status-page/_stage.ts`) moves the saved data to today and makes the other states.

## What the integration needs

1. **The template.** The instance's name stands in two places, `<title>` and `.brand-copy`, both "ACME status".
2. **No change to the data.** The page reads the same `/live.json` and `/archive.json?v=`, schema version 3.
   Loading, refreshing, staleness and merging are the live page's own code.
3. **Fonts.** The site's face is Ubuntu, and the worker's policy blocks every font. To have it, serve
   `/fonts/ubuntu-400.woff2`, `-500` and `-700` (from `@fontsource/ubuntu`, about 95 KB together) and add
   `font-src 'self'`. Without that the page falls back to the system font and still works.
4. **The favicon**, from this folder.

## To confirm with the worker's team

- **The overall status** is worked out on the page from the checks it shows, so it always agrees with
  them. `live.json` has its own `overall`; the two should use one rule.
- **"Ongoing"** is shown on every incident in `live.json`, taking those as the open ones and the archive as closed.
- **Availability is cut, not rounded:** 99.996% reads 99.99%, so "100%" means no failed check. If contracts
  quote this number, agree on it first.
- **A new check** that `SERVICES` does not list shows its own name, under "Other".

## What changed for the reader

- One status for the whole environment opens the page and names what is affected, on either tab.
- Endpoints are grouped as Platform, Transports and Integrations. Where one stands alone it keeps its full
  name ("CoAP transport"), because CoAP is in two groups.
- Each status has its own icon, and a colour means the same thing everywhere.
- Incident history opens in the page, 20 at a time, instead of in a window over it.
- On a phone the bars are always daily, so they are wide enough to see and tap.

## Not solved here

- **One outage reads as many incidents.** The saved 286 fall into 52 bursts, up to 10 in one.
- **An incident says what, how bad and when, and never why.** Causes and updates need somewhere to be written.
- **Bars are in UTC, incidents in the reader's time zone.** Both now say so; one clock would be better.
- **The page is public and its tooltips show server addresses.** Worth deciding on purpose.
