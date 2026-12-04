**Verdict:** merge. Carry L42Text's `md:true` inline-markdown parser and its `label`/`small`/`muted` variants into the `ui/` home; carry old's block rhythm (`.flow`) forward unchanged — new text needs it.

**Seen:** `text-500/1920-light/dark`: both render h1-h4, body and the long-wrap paragraph correctly at both widths; new's headings are visually smaller/lighter at the same semantic level (its own clamp scale, not the page's `h1`-`h4` sizes). Biggest gap: wrapped in the same `.flow` div, old gets full page rhythm between every block; new's L42Text instances sit almost flush against each other (its own `--l42-*` font-size feeds the "next element's own font-size" margin calc, shrinking the gap) — new text needs its own spacing story before anything replaces old's.

**Features:** old has `ul`/`ol`/`li` (lists) and a real `small` tag; L42Text has neither — only flat lines (`h1-4`, `body`, `label`, `small`-as-variant, `muted`) plus `md:true` inline bold/code/link, which old has no equivalent for (old demos use raw markup instead).

**Edge cases:** long text wraps cleanly both sides; empty string renders nothing visible both sides, no crash.

**A11y:** both use real `h1`-`h4`/`p` tags (`tag_for`), so heading semantics and the link's `<a href>` are sound on both sides; not checked for focus order (no interactive text elements).

**Users:** old `ui-text` has 0 real consumers (elements-only, no class); new `L42Text`/`{is:"text"}` is used 453 times in the design repo's `page.jsonl` — the dominant consumption path.

**Caveat:** did not check `md:true`'s link target validation beyond the regex in the source.
