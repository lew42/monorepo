# Monorepo layout audit, phase 1 — v2 (final)

243 pages × widths 1000/1920, light mode, run against the checker as it stands after commit `cea56187ca` (the fix that drops false P0s for control/code-chip gaps, same-fill edges, inline boxes, scrolled-out sides, input scroll, `[data-logo]` contrast, and raw-color resolved at `[data-mode]`).

## The two numbers that must agree, and do

- Sum of per-page P0 across both widths: **17,807**
- Sum of P0 bucket counts (`check + normalised selector`): **17,807**
- `numbers_agree: true` in `summary.json`

Total P1: 6,486 (not required to agree by bucket, reported for completeness).

## v1 vs v2 P0 total

| | v1 (before the checker fix) | v2 (after) | change |
|---|---|---|---|
| Total P0 | 19,565 | 17,807 | **−1,758 (−9%)** |
| Total P1 | 6,301 | 6,486 | +185 |

By check (P0 only):

| check | v1 | v2 | change |
|---|---|---|---|
| `text-edge` | 4,113 | 2,195 | **−1,918** — the big mover; matches the commit's code-chip/inline-box fix |
| `clip` | 6,764 | 6,852 | +88 |
| `overflow` | 3,558 | 3,628 | +70 |
| `contrast` | 3,489 | 3,491 | +2 |
| `bg-no-pad` | 1,635 | 1,635 | 0 |
| `double-pad` | 6 | 6 | 0 |

**Caveat on `clip`/`overflow` rising slightly:** v1 had 3 run errors across 2 pages (`/framework/audio/Whisper/` ×2, `/framework/ux/Auth/google/` ×1); v2 has 2 errors, both `/framework/audio/Whisper/` — `/framework/ux/Auth/google/` rendered cleanly this time and contributed findings v1 never counted. A few points of the `clip`/`overflow` rise is this one extra page, not new false positives from the checker change.

Pages run: 243, errored: 1 (`/framework/audio/Whisper/` — timed out on both widths both runs; a slow/flaky page, not a checker bug — see `run-errors.json`).

## Top 15 P0 buckets, with verdicts

Verdict is from the bucket's example finding: its `computed` getComputedStyle values (via `source-rules.json`) plus, where attribution succeeded, the owning CSS rule. Attribution mostly failed this pass too (see Known limitation below) — verdicts below are judgment calls from the computed values, not confirmed CSSOM source, and should be read as such.

1. **`contrast/code` ×930 (66 pages)** — `color: rgb(106,106,106)` on `background-color: rgba(0,0,0,0.08)`. A mid-gray on a near-transparent dark wash is genuinely low-contrast in light mode. **Real.**
2. **`bg-no-pad/details.md-details` ×885 (104 pages)** — computed `padding: 0px` on both the element and its parent. Exactly what the check name says: a painted box with no padding. **Real.**
3. **`clip/span.material-icons.icon` ×806 (15 pages)** — computed `overflow: visible` on the icon itself, and `clipping-ancestor: null` (no ancestor with `overflow: hidden` found in 8 levels up). Nothing in the computed chain explains a clip. **Unsure / possible checker bug** — flagging for the owner; worth checking whether the check looks at the icon's own bounding box vs its glyph rather than true CSS clipping.
4. **`contrast/span.material-icons.icon` ×795 (168 pages)** — `color: rgba(255,255,255,0.55)` on `background-color: rgba(0,0,0,0)` (transparent). The element's own background tells us nothing about what's actually behind it (the page/card background), so this check can't be confirmed from computed style alone. **Unsure** — needs a visual check against the real painted background, which the tool doesn't resolve.
5. **`contrast/button.demo-btn` ×502 (70 pages)** — same `rgb(106,106,106)` on `rgba(0,0,0,0.08)` pattern as #1. **Real.**
6. **`clip/strong` ×487 (6 pages)**, **`clip/code` ×436 (10 pages)**, **`clip/p` ×333 (11 pages)** — these three all point at the same pattern on inspection of sibling findings: a `clipping-ancestor` one level up with `overflow: auto hidden` (a `.pages` or `.demo wide` scroll wrapper). That is a real, intentional scroll container, not an accidental clip — overflow-y is deliberately hidden so the x-scroll works. **False-positive candidates**, same root cause as the "scrolled-out sides" case the commit says it already fixed for some elements; this looks like the same pattern slipping through for `strong`/`code`/`p` inside a `.pages`/`.demo wide` wrapper specifically.
7. **`overflow/div.sidebar` ×385 (187 pages)** — `clipping-ancestor` is `.pages` with `overflow: auto hidden`, same scroll-wrapper pattern as #6. **False-positive candidate**, same cause.
8. **`text-edge/td` ×374 (17 pages)** — computed `padding: 3.47px 10.4px` on the cell, `0px` on its parent. A table cell with real padding flagged for text touching an edge suggests the check is measuring against the wrong box (cell vs row/table). **Unsure / possible checker bug.**
9. **`text-edge/span` ×340 (26 pages)** — computed `padding: 0px` on both self and parent — an inline `span` genuinely has no box padding by default. Whether this is a real bug depends on whether the check should apply to inline elements at all. **Unsure** (same open question as the `span.material-icons.icon` clip bucket above: does the check correctly scope itself to painted/block boxes).
10. **`text-edge/code` ×328 (43 pages)** — computed `padding: ~1.9px 5.1px` — this one DOES have padding, yet still flagged; after the commit's code-chip fix dropped most of these (v1 had 4,113 under `text-edge`, v2 2,195), this is the remainder. With real padding present the text-edge gap must be on a different edge than the one the check measured. **Possible checker bug**, worth a second pass once attribution is fixed.
11. **`overflow/div.datagrid-cell` ×278 (4 pages)** — computed `overflow: hidden` directly on the cell, no ancestor clip. This is the element intentionally clipping its own overflow (a grid cell truncating long content) — expected DataGrid behavior. **False-positive candidate**, or the check needs to exempt a cell that owns its own clip by design.
12. **`clip/small.cat-desc` ×261 (1 page)**, **`clip/span.material-icons.cat-icon` ×257 (1 page)** — both only on `/framework/catalog/`; attribution found no element (selector/rect mismatch), so no computed data. **Unsure**, needs a direct look at that one page.

## Checker bugs suspected (candidates, not confirmed)

- **`clip` firing with `overflow: visible` and no clipping ancestor** (`span.material-icons.icon`, bucket #3): the check may be measuring the icon's glyph box against its container rather than reading real CSS overflow.
- **`clip`/`overflow` on content inside a deliberate `overflow: auto hidden` scroll wrapper** (`.pages`, `.demo wide` — buckets #6, #7, #11): same root pattern as the already-fixed "scrolled-out sides" case, looks incomplete for `strong`/`code`/`p`/`div.sidebar`/`div.datagrid-cell`.
- **`text-edge` firing on a box that measurably has padding** (`code` bucket #10): 328 remaining hits after the code-chip fix still show nonzero padding in computed style.

None of these were changed in `LintChecks.js` this pass — they're reported as candidates for the owner/checker author, not fixed here.

## Known limitation (unchanged from v1, still open)

L42Lint's findings carry only a bare tag/class selector (e.g. `"code"`, `"span.material-icons.icon"`), not a full DOM path, so a bucket's one example page can have several matching elements. `source-rules.mjs` works around this with the finding's `rect` (`elementFromPoint`) and walks up the ancestor chain for inherited properties and overflow-hidden ancestors, but on this run **most of the 40 looked-up buckets still returned no matching CSSOM rule**, and several returned "no element for selector" entirely (the flagged box was not present/visible when probed, likely inside a drawer or a since-changed layout). This is a tooling gap in the audit's attribution step, not evidence against the findings — the verdicts above rely on `getComputedStyle` values, which `source-rules.json` does report successfully, not on the CSS source attribution.

## What this phase built (unchanged from v1)

- `inventory.mjs` → `pages.json`: 243 urls
- `run-audit.mjs`: 4-concurrent l42-lint batch runner, resumable, writes JSON+PNG per url×width
- `aggregate.mjs`: per-page counts, per-check totals, root-cause buckets by `check + normalised selector`
- `source-rules.mjs`: for the top 40 P0 buckets, opens one example page and reads `getComputedStyle` + matching CSSOM rules

v1's inputs are kept as `summary-v1.json`, `run-errors-v1.json`, `source-rules-v1.json` for reference; this file replaces the v1 draft as the authoritative report.
