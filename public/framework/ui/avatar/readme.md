# avatar

A circle, sized by a token, that holds initials or a photo — and stacks into a ring of overlapping circles. No `ui.avatar()` — copy the markup.

## Use

```js
span.c("ui-avatar", "ML");
span.c("ui-avatar accent", "AK");
```

## Watch out

- Size is the `--avatar` token, never a variant class — there is no `small`/`large` — [avatar.js](avatar.js)
- `line-height: 1` and a small `padding` keep initials off the circle's own edge at a tiny scale (a 25%-zoom catalog thumbnail flagged it first, 2026-12-02; `styles/layouts/`'s `smoke-preexisting` task).

## More

- [page](/framework/ui/avatar/) — the stack, photos, and the ring/overlap CSS
- [`doc/architecture.md`](./doc/architecture.md) (decisions and why)
- Back to [UI](/framework/ui/).
