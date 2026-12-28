---
order: 120
label: CLI
group: AI
kind: For coding agents
about: 'The ThingsBoard CLI for AI coding agents: a solution built, fixed and shipped as code, through git. A terminal prompt on violet.'
signature: colour
colourRole: Tile fill
colours:
  first:
    light: 'var(--color-product-cli)'
treatments:
  colour: shipped
  glyph: shipped
guideline:
  symbol:
    - A terminal prompt
  light: Colour tile, violet
  dark: Colour tile, violet
  small: The glyph, in violet
  dont:
    - 'Use the violet tile outside the AI section: the menu and the footer have one of their own, in the Menu alignment set'
actions:
  - kind: build
    what: 'the AI section’s violet from --color-product-cli, in place of the literal in ai-visual.ts, once Round 1 is decided'
candidates:
  - id: current
    status: shipped
    note: Colour tile, violet, in the AI section only
  - id: a
    status: exploring
    note: 'The CLI as a product: a mark that holds outside the AI section, to Round 4’s brief'
    toDraw: true
---
