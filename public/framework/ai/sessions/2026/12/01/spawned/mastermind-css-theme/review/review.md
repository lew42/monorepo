verdict: pass

# Review: the CSS and theme proposal

Read-only. Read `page.jsonl`, then checked five claims against the code.

## 1. Does it answer the whole request? Nearly.

All covered: inventory, theme vs App, modes, surfaces, page root, scroll model, consolidate vs rebuild, phased plan with the lint gate.

Missing:
- [ ] Old `theme-lew42` users outside the two apps (guide demos using `paper.css` and `terminal.css`): "keep or delete" is left open after phase 2.
- [ ] Who enforces "grey page, cards directly on it": the 3-darken lint rule is named, but no phase costs it.
- [ ] Phase 3 (document scrolls): its check column omits the `/system/` pages and the mobile URL bar.

## 2. Five claims against the code

| # | Claim | Result | Evidence |
|---|-------|--------|----------|
| 1 | 11 overridden names | right | The theme's 27 defs and framework.css share `--dark --font --ink --line --prime --prime-ink --radius --subtle --surface --tint --wash` |
| 2 | `.pages` overflow at Page.css:58 | right | Rule starts at :58, `overflow-y: scroll` is :61 |
| 3 | design `app.js` calls `lew42(this)` | right, line off | It is `design/public/app.js:22`; the page says :27 |
| 4 | `--line` in 242 files | not reproduced | I count 268 (`var(--line` in `public/`, no session logs), 326 for any use; same order, conclusion holds |
| 5 | Muted contrast 4.66/4.53/4.39/4.26 and 5.59/5.40/5.21/5.01 | right | Recomputed exactly: 5% black per darken on #f5f5f5 |

Also: the `l42.css:234` dark-card workaround is the rule at :235, under its comment at :231-234 (harmless).

## 3. Weakest decision: 5, "the document scrolls"

- It touches every page, the breadcrumb, the sticky sidebar, `.page.fill` and `.solo` (they rely on `overflow: auto` and `min-height: 100%`), and the 100dvh rail at Page.css:1181.
- It is costed at $8-12 and justified mostly by looks (URL bar, screenshots).
- The proposal admits it has not checked which pages need the old model.
- Push back: make it its own optional phase after the kit and bridge land, and decide it from that check. Nothing else (modes, darken, page-root padding 0) depends on it.

## 4. Level 1 in 30 seconds? Mostly.

- Gets across: "consolidate onto the kit, $45-75, six decisions".
- Loses a newcomer: "bridge", "darken", "light-dark()", "data-mode", "the kit" appear before any is explained, and decision 4 packs contrast numbers into one sentence.
- Fix: one plain line per decision, terms defined.
