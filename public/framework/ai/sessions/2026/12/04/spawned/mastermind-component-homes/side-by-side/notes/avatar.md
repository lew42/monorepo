**Verdict:** merge. Carry old's stacked-overlap ring (`.ui-avatars`) and its `accent`/`wash` fill variants forward; keep new's auto-initials-from-name and size-token prop, drop the size scale per the owner's direction (size should come from a container query, not a prop).

**Seen:** `avatar-500/1920-light/dark`: old shows a 3-up overlapping stack with a surface-colour ring, then two photo avatars and two initials edge cases. New has no stack/ring concept at all — I could only lay its avatars in a flat row; every photo in new renders **desaturated** (`filter: grayscale(1)` in `l42.css`, by design — "photos are grayscale" per `L42Image.js`'s comment), where old's photo stays in colour. That is a real, intentional brand difference, not a bug.

**Features:** old: stacking + ring, `accent`/`wash` colour variants, raw text content (caller computes initials). New: auto-initials from `name` (splits on whitespace, takes first 2 words' first letters, uppercases) or an explicit `initials` override, a numeric `size` scale (2/3/4) — but no stacking, no colour-variant prop, and photos are always grayscaled.

**Edge cases:** long name ("A Very Long Name") → new correctly shows "AV"; old just overflows "A V" wrapped text in the circle since it has no truncation logic (caller's job). Empty name: old shows a blank filled circle; new falls back to "?" per its source, but legibility against the light fill wasn't confirmed from the shot.

**A11y:** old's `img` carries `alt=""` (decorative, name not read); new sets `alt=o.name` — better for a screen reader when a name exists.

**Users:** old `ui-avatar` has 4 real consumers (`screens/page.js`, `screens/specs.js`, `team.js`, `testimonials.js`); new `L42Avatar`/`{is:"avatar"}` is used 43 times in the design repo's `page.jsonl`, 0 direct JS consumers outside `lew42/`.

**Caveat:** couldn't confirm the "?" empty-name glyph is legible at default contrast from the screenshot alone.
