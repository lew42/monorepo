# Requirements: one gap, and % padding on grid cells

The owner approved two steps of the [`--l42-*` token audit](/framework/styles/doc/l42-tokens.md)'s migration plan (the brief, as relayed to this task: the first line of [session.jsonl](session.jsonl)).

1. **Unify the gap formulas.** `--l42-gap` and `--gap` differ (40px vs 19px in a 1600px container).
   - Measure how both are used and pick one formula.
   - `--gap` wins; `--l42-gap` becomes an alias of it.
   - Verify with before/after screenshots and lint at 400, 1920 and 3440 on the blog, framework ux, a lew42 design page and the Masonry demo.
   - Out of scope: flipping the colour bridge.
2. **Test percentage padding on grid children.** Try `.grid > * { --pad: calc(clamp(1rem, X%, 4rem) * var(--size)) }`.
   - Pick X by measuring, and see whether `--pad-card` becomes unnecessary.
   - Watch auto tracks (a `%` counts as 0 while they are sized) and nested inherited `--pad`.
   - Don't touch flex.

**Hard rule:** don't make anything worse. Zero new lint findings, and no visual regressions beyond the intended spacing change. If a change can't be done safely, stop and report findings instead.

**Deliverables:** docs updated (sizing.md, l42-tokens.md, grid-notes.md); commit, merge into compliance/dev, push; report what changed with before/after numbers ([report.md](report.md)).
