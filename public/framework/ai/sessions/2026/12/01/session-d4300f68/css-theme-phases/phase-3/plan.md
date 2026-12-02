# Phase 3 plan: a flush page root

**MVP (this phase):** one opt-in word, `flush`, on `.app` (in `core/Page/Page.css`). The design site wears it; the monorepo does not, so its pages cannot change.

```
.app.flush
└── .pages          pads 0
    └── .page       pads 0
        ├── section   full-width band, pads itself by --pad, content stops at 1600px
        ├── section   prose inside stops at about 70ch
        └── section   (the last one also pads the bottom)
```

A census of which shells need `.pages` as the scroller decides 3b.

**Why an opt-in and not the default:** the monorepo has 130+ pages built on the padded 40em `main` track (`Page.css:170-193`, its gutter history in the comment there). Switching them all is phase 6. An opt-in lets the design site follow the owner's rule today, and each step is one revertible merge.

**Fixes on the way:** site-audit #6, #7, #12, #14, #16 are all the 40em cap; under `flush` the child runs full width, so they should go. The prose line-length P1s on `/results/css-theme/` go with the ch measure.

## Alternatives

- **Make it the framework default now.** One rule, no word. Breaks the inset of every monorepo page at once; the census and shots for 130 pages cost more than this phase. Wins at phase 6, once the design site has proven the rule.
- **A per-page word (`.page.flush`).** Finer control, but every design page would need it; the rule is site-wide. A page that must keep the old shell can opt out later if one turns up.
- **Pad inside the kit only (`.l42-section`).** Leaves non-kit children (title row, site bar, part-text) with no inset at all. The page's direct children are the sections, kit or not.

## Left for later (queued, with the phase)

- Fold `--pad-card` into `--pad` and drop the library pin: needs boxes to be containers, which broke other modules' `@container` queries when tried (phase 4).
- Document scrolling (3b): after the census.
- `--l42-link` light contrast 4.08:1: a Figma fix, then tokens-gen.
- The lint `--site` test fixture to `os.tmpdir()`.
