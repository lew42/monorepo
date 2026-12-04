# stats (ui/stats vs L42Stat)

**Verdict: merge. Keep the old tile (a `.card` holding a muted label and an `h2` value) and add the new `icon`, `sub` and `flip` forms as options on it.**

- **Seen:** [500 light old](shots/stats-500-light-old.png) vs [new](shots/stats-500-light-new.png). Old tiles wrap their label inside a box and break a long number across two lines. New has no box: the stat is just text, so it only looks like a tile once you put it in a card; alone it runs together on one row ("NPM DEPS 3 BUILD STEPS 0 ...") and the icon form stacks the icon above the label.
- **Features:** new adds the lead-icon "feature" form, a muted `sub` line ("+12% this week") and `flip` (value above label). Old has the icon form only as demo markup.
- **Edge cases:** long label: old wraps in the tile, new wraps on one line. Long number: old breaks mid-number (ugly), new never breaks (may overflow a narrow box). Empty value: old keeps an empty tile, new keeps only the label.
- **A11y:** both are plain text in divs; neither uses a `dl` or labels the number. Equal.
- **Users:** old: demo markup only, no code importers. New: design repo page.jsonl only.
- **Caveat:** new needs wrapping in a card to compare like for like; judged as the part it is.
