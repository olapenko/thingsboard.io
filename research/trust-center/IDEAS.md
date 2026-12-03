# Trust Center: ideas from the earlier versions

The versions before this branch are archived as tags, and their branches are deleted. This page lists
what they did that this branch does not, so an idea can be picked up later without reviving an old
branch. Mark the ones worth keeping with `[x]` and delete the rest.

| Tag | Version |
| --- | --- |
| `trust-center-v2` (37650d633) | v2: the draft's pages, six topic cards on the overview |
| `archive/trust-center-v3` (8d8658dd6) | v3: a section bar under the site's bar, hubs, `TcCard`, ISO seals |
| `archive/trust-center-landing` (6cb04fed0) | v3 with an overview that has no bar, and proof plus actions in its hero |
| `archive/trust-center-anchors` (2da34bb7c) | v3 with one page per section and anchored parts |
| `archive/trust-center-anchors-cards` (2cf8d92b9) | "Anchors+": anchors + landing + v2's topics, sidebar, documents table |

**To reuse one:** cut a new branch (`exp/tc-<idea>` off this branch while it is open, or
`feat/trust-center-<idea>` off `handoff` once the Trust Center is there). Copy files from the tag with
`git restore --source=<tag> -- <path>` or read them with `git show <tag>:<path>`. Do not merge an old
tag: they sit on handoff 59aea93ec and on a page structure this branch has left.

## Navigation and structure

- [ ] **Sticky section bar** under the site's bar, led by the Trust Center's name, with the current
      section in its hue and the two actions as buttons; on a phone it scrolls sideways to the current
      section. `archive/trust-center-v3:src/components/TrustCenter/SectionNav.astro`, `src/data/trust-center/nav.ts`.
- [ ] **One page per section with anchored parts**: Compliance holds ISO 27001, ISO 9001, GDPR and
      CCPA, stating the shared certificate facts once; Security holds its four areas as bands.
      `archive/trust-center-anchors`, commit 2da34bb7c.
- [ ] **"On this page" sidebar** from 1024: sticky, marks the part in view, lists the section's other
      pages under it; below 1024 the list sits under the lede. `archive/trust-center-anchors-cards`,
      `TrustCenterLayout.astro` (`.tc-rail`).

## Overview

- [ ] **Topic tiles in the hero** (`heroFoot` slot): six white link tiles across the hero's foot, each
      in its own colour, ending in a grey chevron. `archive/trust-center-anchors-cards:src/pages/trust-center/index.astro`,
      `src/data/trust-center/overview.ts` (`TOPICS`).
- [ ] **A colour per topic** (`TOPIC_HUES`: violet, blue, cyan, fuchsia, pink, emerald), repeated on
      the Security page's part marks. Same tag, `overview.ts`.
- [ ] **ISO seals as proof in the overview's hero**, each linking to its certificate and marked
      Certified, beside Contact us and Report a vulnerability. `archive/trust-center-landing`, commit 6cb04fed0.

## Components

- [ ] **`TcCard`**: a row card (lead, title over its line, tag on the right) and a tile card (lead on
      top, footer aligned across the row); an optional `facts` prop for term/value rows that stack
      below 22rem. `archive/trust-center-anchors-cards:src/components/TrustCenter/TcCard.astro`.
- [ ] **Section washes**: tinted bands in the section's hue instead of the neutral tint.
      `archive/trust-center-v3:src/components/TrustCenter/trust-center.scss`.
- [ ] **Controls with a kind column** (`ItemList` `tagColumn`): the kind chip in a 7rem first column,
      the title beside it; below 750 the kind sits over the title.
      `archive/trust-center-anchors-cards:src/components/TrustCenter/ItemList.astro`, `Controls.astro`.
- [ ] **`Facts`**: term/value rows ruled on the page's ground, each row an anchor the FAQ can link to.
      `archive/trust-center-v3:src/components/TrustCenter/Facts.astro`. (Compare with `FactTable` here.)

## Tags and status

- [ ] **A tag system with meaning**: verdict tags (verified, gated, not yet) in fixed status colours
      with an icon each, self-declarations as outlines; description tags (what kind of control) in the
      section's hue. `archive/trust-center-v3:src/data/trust-center/status.ts`.
- [ ] **`ui/Chip` accents and looks**: solid, tint, outline and dashed, a one-off `accent`, and the
      `icon` the tag used to ignore. A kit change, so it ships as its own layer if taken.
      `archive/trust-center-v3`, commit 2c1bd2dc4.

## Forms

- [ ] **Sub-processor change sign-up** as one field on the Sub-processors page, built like the footer's
      newsletter. Hidden here for now; v3's is the simpler version.
      `archive/trust-center-v3:src/components/TrustCenter/SubprocessorUpdates.astro`.
