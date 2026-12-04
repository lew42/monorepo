# badge (ui/badge vs L42Pill)

**Verdict: keep old.** The new pill adds one thing, an `icon` option, and loses two variants. Carry over nothing but the idea of an icon slot, which the old one already does with `icon()` inside the span.

- **Seen:** [500 light](shots/badge-500-light-old.png) / [new](shots/badge-500-light-new.png): both render the same set. New is smaller, lowercase, and its icon is oversized (the `l42-icon` 1.5x rule applies inside a pill, so the check mark is bigger than the text). Old keeps the icon at text height and its uppercase tracked label reads as a badge. Dark mode is fine on both.
- **Features:** old has `dot` and `dark` variants plus `outline`, `accent`; new has `prime`, `outline`, `icon`, and no dot or dark.
- **Edge cases:** long text: old wraps inside a rounded box (looks like a pill-shaped paragraph), new stays on one line until the row is narrower than the text. Empty: both collapse to a sliver. Neither truncates.
- **A11y:** both are a plain `span`, no role, no state. Identical. A badge that conveys status should say so in text, which both allow.
- **Users:** old: 0 code importers, 3 page/jsonl and 3 framework pages (the layouts apidoc, tags, Content plan). New: 63 `pill` nodes, all in the design repo's page.jsonl, none in the monorepo.
- **Caveat:** the old CSS is 12 lines, the new rule is three small rules in `l42.css`; no real difference in weight.
