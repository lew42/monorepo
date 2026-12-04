**Verdict:** merge. The winner lives in `ui/`: keep old's `.ui-icon-rail`/flush-by-default button and old's manual `aria-pressed` toggle pattern, but adopt new's single-call ergonomics (`new L42Button({icon})` vs. `button.c("ui-icon-btn", () => icon(...))...attr(...)` by hand).

**Seen:** `icon-500/1920-light/dark`: old's row shows inline+framed icon, then a rail of flush / bg / toggle / disabled buttons, all visually flush except the bg one. New's row is just an icon then four `L42Button`s — every one of them renders as a filled square (even "ghost", which is flush but still occupies a bordered-looking box); there is no bare "icon in a frame, no button" look and no rail gap class (I used plain `flex gap`).

**Features:** old has `.ui-icon-frame` (a non-interactive framed icon) and a real `aria-pressed` toggle; new has neither — `L42Button` has no toggle state at all. New's edge: one object literal does icon+label+role+disabled, no manual `.attr()` chain.

**Edge cases:** disabled renders in new (`o.disabled` sets `el.disabled` + `aria-disabled`) but is visually almost identical to an enabled secondary button — hard to tell disabled from the shot alone.

**A11y:** old requires the caller to remember `aria-label` by hand (easy to forget); new auto-sets `aria-label` from `o.icon` when there's no label — strictly better. Both use real `<button>`.

**Users:** old `ui-icon-btn` has 3 real consumers (`FilesTab.js`, `design/ui/page.js`, `Panel/controls.css`); `ui-icon-rail` only appears in a layout baseline, not real code. New `L42View.icon()`/`L42Button` icon prop is used internally by 9+ other L42 components (button, field, item, navbar, panel, pill, stat, tabbar) but not directly from outside `lew42/`.

**Caveat:** did not tab through the toggle/disabled buttons live; read from code + screenshot only.
