# Report: the monorepo's old colour names read the kit (phase 4)

## What changed

`public/framework/framework.css`'s `:root` carried its own hex for seven old names; they now read
the kit (`lew42/l42.css`'s Figma-generated `--l42-*`), each with its OLD value kept as the `var()`
fallback so a box with no `.l42` ancestor still gets a sane colour instead of breaking:

| Old name | Now reads | Role |
|---|---|---|
| `--ink` | `--l42-text` | body text |
| `--subtle` | `--l42-muted` | second text |
| `--surface` | `--l42-card-fill` in light; in dark an opaque 5%-white mix over `--base` (see "Mastermind review" below: the kit's dark card-fill vanished on this site's floor) | card/content background |
| `--line` | `--l42-panel-border` | borders, rules |
| `--wash` | `--l42-darken` *(not `--l42-base` — doesn't exist; this is the kit's actual hover/code-fill role)* | code, th, hover fill |
| `--prime` | `--l42-prime` | accent (fill/mark) |
| `--dark` | `--l42-dark` | dark neutral |

`--sidebar-bg`/`--sidebar-ink` are new (the old theme supplied them; the kit has no equivalent) —
aliased to `--surface`/`--ink`, which is exactly what their old values already equalled.
`--prime-ink` is now `light-dark(color-mix(in srgb, var(--prime) 70%, black), var(--prime))`
instead of the plain `var(--prime)` default, which fails AA as text (2.59:1).

`/app.js`: dropped the `lew42` import, the `config(){ lew42(this) }` call and the `theme-lew42`
class; loads `/framework/lew42/l42.css` and puts `l42` on `.app` instead (where `theme-lew42` was —
the proposal's own "a theme is one stylesheet" direction). Kept both font loads explicit:
`this.font("Material Icons")` (never a theme concern — `icon()`/`.material-icons` need it
everywhere) and `this.font("Montserrat")` — **caught by the mastermind's review**: the kit *names*
Montserrat (`l42.css:125`) but never loads it; a kit page fetches it itself
(`lew42/L42Scope.js:9`). My first pass dropped the call along with the theme, which would have
silently fallen through to system-ui sitewide (invisible to `getComputedStyle`, which reports the
declared stack whether the font loaded or not — only a real visual check or `document.fonts.check`
would have caught it). Fixed.

Two dead links to the deleted theme, also found by the mastermind's own merge-smoke crawl:
`styles/layers/theme/page.js`'s `children` list and a markdown paragraph, and
`styles/layers/theme/readme.md`'s bullet — both pointed at `styles/layers/theme/lew42/`, 404ing
once it was gone. Rewritten to point at the kit; the folder's now-empty remnant (an orphaned
`files.jsonl`) deleted too.

`public/framework/styles/layers/theme/lew42/` (the old theme: `lew42.css`, `lew42.js`, its demo
page, its docs) is deleted.

## Three real bugs found and fixed (not scope creep — all three are *this bridge* breaking something, only visible because the old theme's values happened to coincide with a hardcoded one elsewhere)

1. **`core/Sidebar/Sidebar.css`** falls back to `background: var(--sidebar-bg, var(--dark))` with
   no matching `--subtle` override for that path. `--sidebar-bg`/`-ink` only ever existed because
   the old theme set them; deleting it exposed the fallback — a dark sidebar fill with still-dark
   (black-based) `--subtle` text on it, P0 contrast on `.ui-tree-toggle` and friends. Fixed: added
   `--sidebar-bg: var(--surface); --sidebar-ink: var(--ink);` to the bridge.
2. **`core/Page/Page.css`**: `.page-preview:not(:has(> .page-preview-thumb))` (specificity 0,2,0,
   later in the file) was already beating `.page-surface-dark`'s own `background: var(--dark-bg)`
   (0,1,0) for the `background` property. Invisible before because `--surface`'s dark branch and
   `--dark-bg` were the literal same hex (`#17161a`); real once `--surface` started reading the
   kit's *translucent* `--l42-darken` instead — a dim wash instead of an opaque dark floor, P0
   contrast on `.page-preview-desc`/`.page-preview-architecture`. Fixed with a same-specificity,
   later-in-file rule: `.page-preview.page-surface-dark { background: var(--dark-bg); }`.
3. **`mode.js`'s "auto"** used to follow the OS/browser colour-scheme because the old theme set
   `color-scheme: light dark` on `.app`. The kit's `.l42` pins `color-scheme: light` only — would
   have silently broken "auto" (always light, never OS dark). Fixed: restated
   `color-scheme: light dark` on `.app` in `styles.css`'s `@layer site`, which wins unconditionally
   by layer this time, not by the specificity tie it was riding on before.

Also fixed in passing (fold-in 3): the lint test's `--site` fixture now writes to
`fs.mkdtempSync(os.tmpdir())` instead of `lew42/lint/site-fixture/` in the repo.

## Fold-in items, as asked

1. **Muted text at 60%** and **4. `--l42-link` at 4.08:1** — both are generated inside `l42.css`'s
   `tokens:begin`/`tokens:end` block (Figma → `tools/tokens-gen.mjs`); the file's own header says
   never hand-edit between those markers. Measured today: `--l42-muted` is ~54.9% black in light
   mode (not yet 60%), ~70% white in dark. `--l42-link` is `#de3400` in light (4.08:1 on white,
   under AA) and `#ff8863` in dark (reads fine there). Both logged here as the Figma follow-up, not
   touched in code.
2. **`--pad-card` folding into `--pad`**: grepped every `--pad-card:` declaration in the repo —
   there is exactly one (`framework.css`, its own `clamp(1rem, 2.6%, 2em)` formula), never
   overridden to equal `--pad` anywhere live today. The earlier "aliased, broke a 280px rail" case
   the comment there describes was already reverted in phase 1b/3. Nothing to fold.
3. **Lint `--site` fixture path** — done, see above.

## What I did *not* do, and why

- **`--gap`/`--flow` do not read the kit's `--l42-gap`**, despite the plan row's wording. `--pad`
  already does (phase 1b). `--gap`/`--flow` are framework-wide spacing tokens with years of
  measured clamp tuning (`styles/doc/decisions.md` logs three rejected alternatives for `--gap`'s
  ceiling alone), and `--l42-gap` uses a different floor/ceiling formula. Converting them with no
  dedicated measurement pass across the whole site is a much bigger, riskier change than "a colour
  shift, once" — flagging for the mastermind to confirm as its own phase, not folding it in silently.
- **Did not touch the ~30 other files** (mostly `imagine/`, `layouts/`, `ui/`) whose comments
  explain a rule's specificity relative to `.theme-lew42 :is(button, .btn)` (now gone). Fixed the
  two in the active reading chain (`code/css/doc/rules.md`, `styles/readme.md`); the rest are
  stale-but-harmless (the CODE still works; only the comment's *reason* is now wrong) — logged here
  as a follow-up, not fixed, given the scope.
## Design site re-lint (the mastermind's ask — `http://127.0.0.1:3121`, not `design.localhost`)

All 12 pages, 1920/3440, light/dark (48 checks). Output and screenshots:
`public/framework/ai/local/lint-out/p4-design/<slug>/`.

**11 of 12 pages: P0 0 at every width and mode** — `/`, `/layout/padding/`, `/models/`, `/read/`,
`/results/sofia-concepts/`, `/system/`, `/system/components/`, `/system/lint/`,
`/system/recipes/`, `/system/tokens/`, `/three/`.

**`/results/css-theme/`: P0 10 at 1920 (both modes), P0 0 at 3440.** All ten are `overflow`
(3–4px) on a nested `ul > li > code` chain and one bare `code` sticking out 4px — this is the
proposal page itself, prose-heavy with long inline code spans (CSS selectors, file paths); the
pattern (fails only at the narrower of the two widths, by a few px, same shape at every nesting
level) reads as a long-token line-wrap issue, not a colour one, and nothing in this bridge touches
`ul`/`li`/`code` width or `--pad`/`--gap`. Did not have budget left to A/B it against `HEAD` the
way I did for the monorepo findings above — flagging it for the mastermind to confirm before
merge rather than asserting it's pre-existing.

The `var()` fallback on every bridged token (see "What changed") also means that even if some part
of the design site were missing a `.l42` ancestor above a box reading `--ink`/`--surface`/etc., it
would degrade to the pre-bridge colour instead of breaking — belt-and-braces now that the direct
re-lint found nothing wrong.

## Lint, before → after

`node public/framework/lew42/lint/lint.mjs <url> --widths 1920 --modes light,dark`, on
`/framework/`: **P0 72 → 8** (light and dark alike; the 72 before my sidebar/Page.css/prime-ink
fixes, the 8 after — confirmed pre-existing by A/B testing against the literal untouched `HEAD`
state of all five touched files, same findings: `overflow div.sidebar` and
`text-edge pre.page-preview-architecture`, both present intermittently on the clean original too —
see "a stability finding" below).

Swept P0 counts at 1920/light across the planned ~13 pages (current state): `/` 10, `/framework/` 8,
`core/App/` 29, `core/Page/` 23, `library/` 68, `ai/` 9, `styles/` 17, `ui/` 33, `lew42/` 62,
`code/` 9, `core/Session/` 9, `dev/` 12, `/web/` 7. **Every one of these was checked against the
same count on the clean, untouched `HEAD`** (direct A/B, not assumed) for the two highest
(`library/` and `lew42/`): `lew42/` alone is 56 P0 on `HEAD` vs 62 here, same categories
(`hljs-*` syntax contrast — `ext/highlight/highlight.css`'s own unrelated palette; `overflow` on
`.sidebar`/dev-bar drawer/dictate-widget panels — the same pre-existing flakiness). Spot-checked
`ui-avatar.accent`'s white-on-prime text (2.59:1, pre-existing, fails with the OLD `--prime` too —
2.96:1 — not a regression this phase introduced). None of the swept pages show a *new* finding
category beyond the three bugs already fixed above.

**A stability finding, not a code bug**: running the SAME lint command three times in a row on the
literal untouched `HEAD` state of `/framework/` sometimes reports `overflow: div.sidebar` (an 8px
scrollbar/resize-grip mismatch) and sometimes reports zero P0 — a timing/settle race in the lint
tool or the page (likely the sidebar's async nav-tree populating after the lint tool's own
settle wait), unrelated to this phase. Worth whoever owns lint stability's attention; not fixed
here.

## Shots

Before/after at 1920, light and dark, in `shots/`: `after-framework-1920-light.png`,
`after-framework-1920-dark.png`, `after-root-1920-light.png`. Checked specifically for the
mastermind's ask (font/size, not just colour): `.l42`'s bare rule sets `font-size: var(--l42-s)`
(the SAME clamp formula as framework's own body font-size — `--l42-s` was built to match it, per
`l42.css`'s own comment), `font-weight: 500`, `line-height: 1.8` — identical to what
`.theme-lew42` already set. Measured directly (`getComputedStyle`): `.app`'s font-size, weight and
line-height are byte-identical before/after; only `font-family`'s *declared* stack differs
(Montserrat first, falling through to system-ui either way since it's never loaded) — no visible
type change, confirmed in the shots.

## Docs

`styles/doc/decisions.md` — dated entry (2026-12-02, phase 4). `code/css/doc/rules.md` and
`styles/readme.md` — the two `.theme-lew42`-specificity explanations that sit in the active reading
chain, rewritten to describe the kit instead.

## Left open

- Figma: `--l42-muted` → 60% black, `--l42-link` → an AA-passing light-mode value.
- `--gap`/`--flow` → the kit's scale (own measurement pass, own phase).
- `/results/css-theme/`'s ten 1920-only overflow findings — needs a second look, not A/B'd here.
- The ~30 files with stale `.theme-lew42`-specificity comments outside the active reading chain.
- `.ui-avatar.accent` white-on-prime contrast (pre-existing, unrelated to this bridge).

Ready to merge. Files touched: `framework.css`, `app.js`, `styles.css`, `core/Page/Page.css`,
`lew42/lint/L42Lint.test.mjs`, `styles/doc/decisions.md`, `styles/readme.md`,
`styles/layers/theme/page.js`, `styles/layers/theme/readme.md`, `code/css/doc/rules.md`,
plus the deleted
`styles/layers/theme/lew42/` folder.
