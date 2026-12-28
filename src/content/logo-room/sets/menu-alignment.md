---
name: Menu alignment
status: shipped
basedOn: signature-tiles
opened: 2026-11-11
shipped: 2026-11-13
title: 'The whole family as the site menu and footer list it: tiles at 40, tints lit from above'
summary: 'The set the live menu and footer draw since 13 November 2026: tiles at 40, gradient tints, the menu’s names and order.'
brief:
  - topic: What this set is
    points:
      - 'The whole family as the site menu and footer list it: their tiles, glyph files, names and order.'
      - 'Proposed here on 11 November 2026, merged as thingsboard/thingsboard.io#863 on the 12th, on main from the 13th. It replaced Signature tiles.'
      - 'Checked against the live site on 28 December 2026: every drawing, colour, name and size below is the one it serves.'
  - topic: What did not ship
    points:
      - 'The proposal asked for one 75% fill, 81% for a wide glyph. The menu kept its own sizes.'
      - 'It asked for the CLI’s colours to slide once in 5s. The menu slides them in 12s.'
  - topic: Fill
    points:
      - 'The logomark at 70% of the tile (28 of 40), a product’s glyph at 72% (28.75), TBMQ, the wide one, at 78% (31.125), the CLI at 65.6% (26.25).'
      - 'Platform is not in the menu; the room draws its logomark at the same 70%, so it matches ThingsBoard and ThingsBoard Cloud beside it.'
      - 'So are the IoT Hub, the AI core and the AI Assistant. The tile component, `ui/Mark`, draws all of these at 70% since 28 December 2026; it drew the logomark and icons at 59%.'
      - 'Lab’s menu, footer and docs hub draw this set since the same day, at the component’s sizes: a product’s glyph at 28 of 40, TBMQ at 32.'
  - topic: The list tile
    points:
      - '40 in the menu and the footer, where the lists drew 32 before; the radius stays 32% of the tile.'
      - 'A tile is opaque: a hovered row never shows through it.'
  - topic: The Tint tile
    points:
      - 'A gradient of the product’s list colour, lit from above, in place of the flat 12%.'
      - 'On light: 6% at the top to 20% at the foot, on white. On dark: 22% at the top to 8%.'
      - 'A product’s glyph keeps its artwork’s own two tones on both grounds.'
  - topic: The Colour tile
    points:
      - 'ThingsBoard on #178649 and ThingsBoard Cloud on #3d50f5, with the sheen the earlier tiles had.'
  - topic: ThingsBoard CLI
    points:
      - 'Its own glyph: a terminal window cropped to its outline.'
      - 'Its tile: the AI mark’s colours as one long slanted gradient, sliding once in 12s; 16% strong on light, 28% on dark.'
      - 'The glyph in the text’s ink: #17181c on light, white on dark. At rest under reduced motion.'
      - 'Still marked a stand-in in the site’s code, until the design team’s logo proposal.'
  - topic: Mobile Application
    points:
      - 'The platform’s logomark in graphite #4a5068 on a pale tile, #f8f9fd at the top to #e3e7f5 at the foot.'
      - 'On dark: a glass tile, the logomark white.'
      - 'Still marked a stand-in in the site’s code, until the app has an icon of its own.'
  - topic: Names and order
    points:
      - 'IoT platform: ThingsBoard (On-premises IoT Platform), ThingsBoard Cloud (Platform-as-a-Service).'
      - 'Product ecosystem: ThingsBoard CLI, Edge, IoT Gateway, Mobile Application, Trendz Analytics, TBMQ.'
      - 'The room keeps the CLI in its AI group; the menu lists it first in the ecosystem.'
      - 'Lab’s menu and footer list the CLI first too since 28 December 2026. After it lab keeps its own order.'
  - topic: IoT Hub
    points:
      - 'On its White tile here. The menu and the footer give it no tile: a plain link.'
      - 'Its symbol is the hub in the docs’ product selector, the social cards and the homepage card. The live site no longer draws the store.'
      - 'Open: the homepage card draws the hub in the orange #e8590c; its record has amber.'
  - topic: Platform, AI core, AI Assistant
    points:
      - 'The menu has no row for them. Their tiles are as they were; only their artwork grew, to 70%.'
  - topic: Community Edition
    points:
      - 'An additional mark: the logomark on CE navy, as Cloud wears it on indigo.'
      - 'Legacy: kept on record, not drawn on the live website. The menu has no row for it.'
fill:
  logo: 70
  icon: 70
tiles:
  community:
    name: Community Edition
    tile: colour
    art: thingsboard
    status: legacy
    scale: 70
    change: 'Kept on record in CE navy. Legacy: not for the live website'
  onprem:
    name: ThingsBoard
    tile: colour
    art: thingsboard
    hue: '#178649'
    scale: 70
    line: On-premises IoT Platform
    change: 'The menu’s name for it; the logomark at 70%, where the lists drew 62.5%'
  cloud:
    name: ThingsBoard Cloud
    tile: colour
    art: thingsboard
    hue: '#3d50f5'
    scale: 70
    line: Platform-as-a-Service
    change: 'The menu’s name for it; the logomark at 70%, where the lists drew 62.5%'
  cli:
    name: ThingsBoard CLI
    tile: waves
    scale: 65.6
    line: Build IoT solutions with AI agents
    change: 'New in lists: a terminal window in the text’s ink on a tile of the AI mark’s colours'
  edge:
    tile: tint
    hue: 'var(--tint-edge)'
    scale: 71.9
    line: Edge computing
    change: 'The Tint tile as a gradient lit from above, where the lists drew a flat 12%'
  iot-gateway:
    tile: tint
    hue: 'var(--tint-gateway)'
    scale: 71.9
    line: Connect legacy protocols
    change: 'The Tint tile as a gradient lit from above, where the lists drew a flat 12%'
  mobile:
    name: Mobile Application
    tile: glass
    art: thingsboard
    ink: '#4a5068'
    scale: 70
    line: IoT mobile product
    change: 'The platform’s logomark in graphite on an app icon’s pale tile, where the lists drew a green Tint tile'
  trendz:
    name: Trendz Analytics
    tile: tint
    hue: 'var(--tint-trendz)'
    scale: 71.9
    line: Data analytics and Prediction
    change: 'The menu’s name for it; the Tint tile as a gradient lit from above'
  tbmq:
    tile: tint
    hue: 'var(--tint-tbmq)'
    scale: 77.8
    line: Scalable MQTT broker
    change: 'The Tint tile as a gradient lit from above; last in the ecosystem; its brackets the same distance from the ring, where the earlier drawing had the right one 4 units out'
order:
  - platform
  - onprem
  - cloud
  - community
  - cli
  - edge
  - iot-gateway
  - mobile
  - trendz
  - tbmq
---
