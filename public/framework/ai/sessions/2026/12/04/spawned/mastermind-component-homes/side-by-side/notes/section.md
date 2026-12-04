# section (ui/section vs L42Section)

**Verdict: not a pair. Keep both.** `ui/section` is a debugging aid: a wrapper that shows its own class names on hover so browsing teaches the class vocabulary. L42Section is the page band (fill, pad, gap, columns, squeeze, image background, ratio). The first report listed them as twins from the names alone.

- **Seen:** [500 light old](shots/section-500-light-old.png) vs [new](shots/section-500-light-new.png): old is a 1px outline around each block; new is a filled band with its heading and card columns.
- **Features:** new has kicker, title, text, `cols` (and masonry), `card`, `squeeze`, `darken`, `image`, `mode`. Old has the hover label and a bottom-right variant.
- **Edge cases:** n/a, different jobs.
- **A11y:** new renders a `section` element; old a plain `div`. Old's label is a CSS pseudo-element, so it is not announced and not touchable (hover only).
- **Users:** old: used in core/Page floating layout and the Sidebar walkthrough demos, nowhere else. New: design repo page.jsonl only.
- **Recommendation:** the hover-label wrapper belongs in a dev tool (dev/), not ui/. The band belongs in ui/ as `section`.
