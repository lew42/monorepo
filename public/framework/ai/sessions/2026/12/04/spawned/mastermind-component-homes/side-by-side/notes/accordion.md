# accordion (old `ui/accordion`; no true L42 twin)

**Verdict: keep old.** It is two CSS rules around native `<details name="faq">`; the browser does the "one open at a time". The closest new piece, `L42PanelSection`, is a panel section header, not an FAQ row.

- **Seen:** `accordion-500-light-old.png`: each item is a bordered button-like summary with the answer below; the browser's own triangle marker. `accordion-500-light-new.png`: flat hairline-separated rows with a chevron and a bold label, calmer and closer to a settings panel. Both wrap a long question. An empty answer leaves a blank gap in new and no gap in old.
- **Features:** old gives exclusive-open through the shared `name` attribute. New has `closed`, a header checkbox and an action icon, but no exclusive mode (each section opens on its own).
- **Carry over:** take the new hairline look and chevron into the old CSS (a style change, no new component).
- **A11y:** both are native `<details>/<summary>`, so keyboard and screen readers work. Focus ring not probed on either.
- **Users:** old `ui-accordion-item` 12 files. New `L42PanelSection`: inside `L42Panel` only.
- **Caveat:** did not test open/close animation (neither has any).
