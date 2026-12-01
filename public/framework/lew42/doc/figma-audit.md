# Figma vs web: superseded by the parity page

The row-by-row audit that used to live here is now a live page, checked deeper than this file ever
went (hover, pressed, focus-visible, disabled, icon slots, every variant): **[design.localhost/system/parity/](http://design.localhost/system/parity/)**.

Its data is `parity.json` in the design repo (`public/system/parity/parity.json`); the page itself is
generated from that file by `tools/parity-page.mjs` — never hand-edit either.

## The counts (2026-12-01)

38 features checked across 15 masters: 24 already matched, 12 fixed this pass, 2 left open (with why,
on the page). The one finding that applies to every row: **no master in file `JYGQX0WaBO4HcGMZTkL2rx`
carries a Hover/Pressed/Disabled/Focus variant** — every component page is one static specimen. So
every state fix in this pass (pressed, focus-visible, disabled, and the hover a few controls were
still missing) came from the web's own darken/prime tokens, not a Figma value, because none exists.
