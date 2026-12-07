# Focus — reports the owner's navigation and selection to Servex, in memory only

Dev-only, like everything in this tier: inert off `localhost`/`*.localhost` (the one rule
in [dev's own readme](../readme.md)). One file, [`Focus.js`](./Focus.js): a `fetch` to
Servex's `Focus` store on every route change and every click on a `[data-focus-id]`
element, so a cloud voice agent reading `call({tool:"focus"})` knows where the owner is —
"the owner is on /system/mouse/, selected SM2-06" — without the owner saying so out loud.

## Use

Imported once, for the side effect, the same shape as `ext/demo/app.js`:

```js /app.js
import "./framework/dev/Focus/Focus.js";
```

Mark a clickable element as a selectable "item" with `data-focus-id` (and optionally
`data-focus-label`); one delegated listener here does the rest. Without it, a click inside any
card reports that card, its title as the id, so most pages need no markup.

## Watch out

- Nothing is written to a file — a fire-and-forget POST, swallowed on any error.
- Wired through one shared hook, `Router.on_navigate` (`core/Router/Router.js`'s
  `activate()`), not per-site code — see [Servex/doc/focus.md](../../../../Servex/doc/focus.md)
  for the full design, who writes, who reads, and the alternatives rejected.
