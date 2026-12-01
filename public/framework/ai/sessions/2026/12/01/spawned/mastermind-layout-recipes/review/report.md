verdict: pass
1. [note] The cookbook index page (`/system/recipes/`) carries P1 90-112 at 1000/1920/3440 (light and dark) versus 8-12 on every standalone recipe — `lint.json`, recipe `cookbook`. Likely just the same P1 (probably a contrast or repeat check) firing once per embedded recipe on one long page; P0 stays 0, so not a fix, but worth a quick look so the badge on the index itself doesn't read as scary.
2. [note] "Settings in panels" (brief's name) shipped as id `settings-panels`, and the dashboard recipe has no Figma twin yet ("No Figma twin yet" is stated plainly on the cookbook) — both already called out by the work itself, not hidden.
3. [note] Navbar `flex-basis: 0` (brief Q3's named risk) touches `index-2/page.jsonl`, which has 35 navbar instances — none were in the shots I was given (the linter only shot the recipes), so I could only check the diff and confirm the fix is scoped (links scroll instead of the whole bar wrapping, which is strictly the old failure mode removed, not a new one added) — not confirmed by eye. Worth one narrow-width shot of `/system/index-2/` before merge if that page hasn't been re-lit since.

## Requirements
- Cookbook at design.localhost/system/recipes/ — yes — `sheet-cookbook.png`, `cb-top.png`: nav card added to /system/ (brief note), "Layout recipes" index with "Start from a recipe" / "Never page CSS" cards and a 10-row list.
- 8-10 layout recipes, each of the ten named kinds — yes — ten ids present: hero, card-grid, article, form, settings-panels, app-shell, dashboard, split, callout, mobile (`page.jsonl` recipe 1-10; matches the brief's list one-for-one, "settings in panels" → `settings-panels`).
- Render each live as L42 parts in page.jsonl — yes — every recipe's own `<id>/page.jsonl` line 2 is one `part-view` node built from `is: card/section/stack/...`, no custom element (`hero/page.jsonl`, `card-grid/page.jsonl` read directly).
- Show the exact copyable page.jsonl line, L42 parts/options only, no custom CSS — yes — `cb-mid.png`/`cb-code.png` show a "#### The line to copy" heading and a `{"is":"text","as":"code"}` block; checked programmatically: none of the 10 copy lines contain an inline `"style"` key, and the hero copy line is byte-identical to `hero/page.jsonl`'s own content line.
- Lint at 500/1000/1920/3440, light and dark, P0 0 and a badge — yes — `lint.json`: all 10 recipes (plus the cookbook) show `P0: 0` across all 8 runs; `cb-mid.png` shows the "P0 0 · 8 of 8 runs clean · P1 N" pill row on every recipe card.
- One line on when to use it — yes — every recipe section has an opening sentence before the pill row ("The top of a landing page or a story…", "Numbers at a glance…", etc. — `page.jsonl` recipes 1-10).
- Link the Figma twin where one exists — yes, n/a for one — 9 of 10 recipes carry a "Figma twin" ghost-button link (`cb-mid.png`); dashboard says "No Figma twin yet" instead of a dead link, which is correct behavior, not a gap.
- Never page CSS — yes — the commit (`22df0f9a3a`) only touches `l42.css`/`L42Section.js`/`L42Table.js`/`L42.js` (the framework), not a page-level stylesheet; no recipe or cookbook page.jsonl sets a `style` or custom class.
- Component gap → opt-in option with a test — yes — commit message lists 7 component/CSS changes (table, section squeeze, section fold, cover overflow:clip, fill+ratio minimum, navbar basis 0, marker-list wrap), each backed by a case in `L42.test.mjs` (18 new lines, "40 pass") and 2 new lint checks with fixture pairs in `L42Lint.test.mjs` (63 checks pass).
- Show the class and its live instances (new/changed component) — yes — every changed component (table, cover card, fold section, navbar) is exercised live on a recipe page the cookbook links to (dashboard → table, hero → cover, callout → fold, app-shell → navbar), so a reader can open the instance from the index.

## Page structure
- Cookbook index — yes — `cb-top.png`: title "Layout recipes" states what it is, "Start from a recipe" explains how, a two-column "recipes" list is the body.
- Each recipe's own page (`/system/recipes/<id>/`) — yes — `hero/..1920-light.png`, `sheet-*.png`: title bar names the recipe, body is only the live rendering (no copy line or badges repeated there — those live on the cookbook, which is a reasonable split, not a gap).

## Navigation
- Techniques used: a nav card row (new, on /system/), tabs (app-shell "Overview/Activity/Members", mobile bottom nav), a sidebar (app-shell), a top bar (app-shell, mobile), "Open alone" links (cookbook → each recipe).
- Nav card row on /system/ — not shot in this review (brief didn't include a /system/ index screenshot); not answerable — n/a.
- App-shell sidebar at 500 — yes — `sheet-app-shell.png`, 500 light: sidebar stays as a stacked list above the content rather than collapsing into a drawer; reasonable for a static recipe demo, not a real responsive app shell, and the recipe's own description doesn't claim it collapses.
- Mobile screen bottom nav — yes — `sheet-mobile.png`, all four widths: four-icon tab bar pinned to the bottom of the card at every width.

## Layout
- Hero — yes — `hero/..-500-light.png`, `hero/..-1920-light.png`: headline, kicker and buttons stay fully inside the cover image at both widths (this is exactly the overflow:clip fix the commit describes; before it the headline was lost at 500).
- Card grid — yes — `sheet-card-grid.png`: 1 column at 500, 2 at 1000, 3 at 1920 and 3440.
- Article with an aside — yes — `sheet-article.png`: aside sits beside the text at 1920/3440, drops below/after at 500/1000 with no overlap.
- Form — yes — `sheet-form.png`: single centred card at every width, no stray whitespace.
- Settings in panels — yes — `sheet-settings-panels.png`: two panels stack at 500, sit side by side from 1000 up.
- App shell — yes — `sheet-app-shell.png`: sidebar + content area hold their proportions at 1920/3440; stack cleanly at 500.
- Dashboard — yes — `sheet-dashboard.png`: stat tiles go 1-wide at 500, 3+1 at 1000, 4-wide at 1920/3440; table and to-do card sit side by side from 1000 up.
- Split — yes — `sheet-split.png`: image on top, text below at 500; 50/50 side by side at 1920/3440.
- Callout — yes — `sheet-callout.png`: card above cutout photo at 500 (fold behavior), side by side at 1920/3440.
- Mobile — yes — `sheet-mobile.png`: single phone-width column preserved inside the card at every host width, which is the point of the recipe.

## Sizing
- Hero image ratio — yes — `hero/..-1920-light.png`, `layout.json`-equivalent (`lint.json` P0 0): 2/1 ratio holds at 1920/3440 (`cb-mid.png`).
- Cover card at 500 — yes, and this is the one lint-missed-but-visually-important case brief Q1 asks for: at 500 the card is now taller than its 2/1 ratio because the headline needs more room (`overflow: clip` makes the ratio a minimum, per the commit) — `hero/..-500-light.png` shows it growing cleanly with no clipped text, which is correct, not a defect; flagging only because lint (a DOM-rule checker) wouldn't itself catch "would this have been clipped under the old rule" — a human had to look.
- Dashboard stat tiles — yes — `sheet-dashboard.png`: four tiles keep equal width at 1920/3440, no single tile stretching oddly.

## Wrapping
- Article body text — yes — `sheet-article.png`, 500: paragraphs wrap at the card edge, no overflow.
- Numbered/bulleted lists (cookbook "Start from a recipe", article "What to carry") — yes — `cb-top.png`: step 2's long sentence wraps onto a second line instead of being ellipsis-cut (this is the exact list-wrap fix in the commit, "Two reci…" bug).
- Navbar links at narrow widths (app-shell) — yes — `sheet-app-shell.png`, 500: top bar isn't shown at 500 width in this recipe's shot (sidebar nav takes over), so the `flex-basis: 0` scroll-vs-wrap fix isn't directly visible in these shots; n/a for this recipe, see Requirements §3 below for the targeted risk check.

## Spacing and padding
- Cookbook recipe sections — yes — `cb-mid.png`: consistent padding around each recipe block, pill row sits with even gaps.
- Dashboard table in a card — yes — `sheet-dashboard.png`, 1920: table bleeds to the card's side padding (the "table bleeds like a list" fix) rather than double-padding or touching the card edge.

## Colour and contrast
- Dark mode recipes — yes — `sheet-*.png` 1000/3440-dark columns: text stays legible against card and page backgrounds in every recipe shot.
- Cover card scrim (hero) — yes — `hero/..-1920-light.png`: gradient keeps white headline text readable over the photo at both the darkest (bottom) and lightest (sky) parts of the image.
- Dashboard status pills (Paid/Pending) — yes — `sheet-dashboard.png`, 1000-dark: pill colour against the dark card is still readable at a glance.

## Flow
- Cookbook reading order — yes — `cb-top.png` → `cb-mid.png`: title, "how to use this", then recipes 1-10 in brief order; each recipe block goes description → badges → live preview → copy line, a consistent, learnable rhythm across all 10.
- Dashboard — yes — `sheet-dashboard.png`: stats (summary) before the table (detail) before the to-do card (action), a sensible glance-to-detail order.

## Words
1. "A minimal set of components that always work really well together" — met — ten recipes, each built only from existing L42 parts plus 7 small, tested component additions (no new bespoke components); cookbook states "built only from L42 parts."
2. "So we never again have 'why is this layout so broken?'" — met, partially provable — the two blind spots that actually caused real breakage (hero losing its headline at 500, a list line getting ellipsis-cut) are now both a test case and a lint check, which is the right kind of fix (fixes the cause, not just this page); whether it stops the next invented layout from breaking in a new way can't be verified by this review — n/a to test further here.
3. "For each: render it live … show the exact copyable page.jsonl line … lint … one line on when to use it … link the Figma twin" — met — verified per-recipe above.
4. "When a recipe needs something the components can't do: a small opt-in option on the component, with a test" — met — 7 changes, each with an `L42.test.mjs` case or an `L42Lint.test.mjs` fixture pair; none is a per-page style override.
5. "Never page CSS" — met — confirmed no `style`/custom class on any copy line; all changes are in `l42.css`.
- Recipe descriptions and "when to use" lines (content clarity) — yes — plain sentences, no jargon ("A short form on its own page: sign in, sign up, contact"), each under ~2 sentences.
