# Plan: the monorepo's old colour names read the kit

Full reasoning is logged in `session.jsonl` (look-first + scope decisions). This is the mapping
table and the file list.

## Mapping (framework.css `:root`)

| Old name | New value | Kit role |
|---|---|---|
| `--ink` | `var(--l42-text)` | body text |
| `--subtle` | `var(--l42-muted)` | second text |
| `--surface` | `var(--l42-card-fill)` | card/content background |
| `--wash` | `var(--l42-darken)` — **not** `--l42-base` (doesn't exist; `--l42-darken` is the kit's hover/code-fill role, same job as `--wash`) | code, th, hover fill |
| `--line` | `var(--l42-panel-border)` | borders, rules |
| `--prime` | `var(--l42-prime)` | accent (fill/mark); `--prime-ink` follows for free |
| `--dark` | `var(--l42-dark)` | dark neutral |

`--tint`, `--pad-card`, `--gap`, `--flow` are untouched (see session log for why — `--gap`/`--flow`
need their own measured pass, `--pad-card` has no live alias to fold).

## Why `.l42` has to go on `.app`

`--l42-*` are declared on `:where(.l42, .l42 [data-mode])`, not `:root` — a `var()` reference
only resolves where an ancestor has the class. So the bridge needs three things in `public/app.js`,
not just the token table:
1. Load the stylesheet: `App.stylesheet("/framework/lew42/l42.css")`.
2. Put `l42` where `theme-lew42` was, on `.app`.
3. Keep `this.font("Material Icons")` (icons break sitewide without it); drop `app.font("Montserrat")`.

## Files

- `public/framework/framework.css` — the `:root` token block + its stale comments (the old
  `--prime`/`--prime-ink` contrast note cites the deleted theme's own #FF8F60, a third value).
- `public/app.js` — drop the `lew42` import/`config()` call/`theme-lew42` class; add the stylesheet
  load, the `l42` class, and the explicit Material Icons font load.
- Delete `public/framework/styles/layers/theme/lew42/` (css, js, page.js, readme.md, doc/*) — dead
  once nothing applies it.
- `public/framework/styles/layers/readme.md` — drop the dead listing.
- `public/framework/styles/doc/decisions.md` — dated entry.
- `public/framework/lew42/lint/L42Lint.test.mjs` — done (fold-in 3).

## Pages to lint + shoot (before/after)

`/framework/`, `/framework/core/App/`, `/framework/core/Page/`, `/framework/library/`,
`/framework/ai/`, `/live/`, `/`, `/framework/styles/`, `/framework/ui/`, `/framework/lew42/`,
`/framework/catalog/`, `/framework/code/`, `/framework/ux/Dictate/`, `/framework/ext/Doc/`,
`/framework/core/Session/`, `/framework/dev/`, `/framework/doc/decisions`, `/web/`,
`/framework/styles/layers/theme/lew42/` (pre-delete, to see the before shot of the thing going away),
`/framework/ai/sessions/`. Plus re-lint the 12 design pages after.

## Cost

Exploration (reading the kit, the old theme, the proposal, grepping readers) ran long because the
brief's literal token list doesn't work without the `.l42`-class finding above — worth the time,
since the naive version would have shipped broken colours sitewide. Budget $25; expect to land
near or slightly over given the lint+shot round on ~20 pages plus the 12 design re-checks.
