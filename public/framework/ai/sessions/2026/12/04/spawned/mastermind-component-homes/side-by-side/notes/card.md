# card (ui/card vs L42Card)

**Verdict: merge. Keep the old `.card` class as the base (it already lives in framework.css and works on any background); carry over from the new one the `image`, `kicker/title/text/buttons` slots, `side`, `cover`, `prime` and `darken` options.**

- **Seen:** [500 light old](shots/card-500-light-old.png) vs [new](shots/card-500-light-new.png): old reads as a card on its own (radius, shadow, hairline). New is a flat white block that only shows when it sits on a section (the first shot, [new bare](shots/card-500-light-new-bare.png), is invisible on a white page). [1920 dark old](shots/card-1920-dark-old.png) vs [new](shots/card-1920-dark-new.png): new is calmer and its image bleeds correctly; old's hand-made negative-margin image bleeds at 500 but sits inset at 1920 because `--pad-card` is not the pad the card uses there. Old body text runs 1,600px wide with no measure; new stops at 65ch.
- **Features:** new has image / side image / cover, kicker, title size, buttons row, `prime` CTA card, `darken` nesting, `cap`. Old has only the class: slots are whatever markup you write.
- **Edge cases:** long text wraps on both; old has no max line length. Empty card: both collapse to the kicker. Many children: old has none built in, new takes `children`.
- **A11y:** neither makes the card interactive; both are a `div` (new a `div` too). Link cards would need an `a`; neither provides it. Buttons inside are real buttons on both.
- **Users:** old: `.card` is a core class, built in 227 monorepo files (`.c("card …")`). New: used by the design repo's page.jsonl only; 0 in the monorepo.
- **Caveat:** new card needs a section parent to be visible. That is a design choice, but a newcomer dropping a card on a plain page sees nothing.
