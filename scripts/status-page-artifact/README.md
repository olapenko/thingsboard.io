# The status page artifact

Builds the review page for the status page design: a summary, and both versions (Private Cloud and ThingsBoard Cloud),
each in every state the lab has. The result goes to `site/`, which git ignores, and is published to claude.ai
by hand.

```
pnpm dev --port 4367                                  # the lab, in another terminal
node scripts/status-page-artifact/capture.mjs
```

| File | What it is |
| --- | --- |
| `capture.mjs` | Takes the pages from the lab, leaves the lab, analytics, chat, search and cookie banner out, takes the two pictures with Chrome, and stops if a local path or address is left |
| `summary.html` | The first page. Its text is written by hand |
| `data.js` | Stands in for the server: answers with the state picked at the bottom of the page, moved up to now |
| `cloud.js` | The site's scripts that the Cloud page keeps |
| `shell.css` | The bar at the bottom: the way to the summary, and the list of states |
