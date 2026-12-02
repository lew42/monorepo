# Report: phase 2, the design site wears no theme

The design site (`design.localhost`) no longer loads the `lew42` theme. The framework and the kit now supply what it needs. Nothing reads as broken, and no page gained a P0.

![design home, no theme, 1920 light](shots/after-design-localhost-1920-light.png)

## What changed

- [x] **Design site drops the theme.** `public/app.js` (design repo, `task/css-phase-2`, `711eb0f`, worktree `C:/Code/lew42/design-worktrees/css-phase-2`): no `lew42` import, no `config` call, no `theme-lew42` class.
- [x] **The kit loads its own fonts** (`576f65fe2`). `L42Scope.prerender()` loads Montserrat and Material Icons. `core/App/Font.js` gained JetBrains Mono. Each font is fetched once.
- [x] **`.app` redeclares `color` and `background`** (`da8444615`). Without it, a box that flips its own `color-scheme` kept the light colours. The theme used to hide this. Why: `styles/doc/decisions.md`, "2026-12-01".
- [x] **Readme note for the one open P1** (`b51453af8`), in `lew42/readme.md`, "Watch out".
- [x] **Default accent confirmed with no theme.** `--prime: #FF6157` (`framework.css:59`) and the kit's `--l42-prime` both show.

## Pairs judged

All eleven pages at 500, 1000, 1920 and 3440, light and dark, are in `shots/` as `before-*` and `after-*`. The monorepo's `/framework/` and `/framework/core/Page/` still wear the theme.

| Page | Result |
|---|---|
| `/`, `/system/`, `/system/recipes/`, `/system/tokens/`, `/layout/padding/`, `/system/lint/` | Same as before, dark mode readable |
| `/system/components/`, `/models/` | Same P1 counts as before, not caused by this task |
| `/three/`, `/results/sofia-concepts/`, `/` door cards | New P1 in light only: a card on the bare page matches its background |
| `/results/css-theme/` | One inline-code item overflows by 4px at 1000 and wider |
| Monorepo `/framework/`, `/framework/core/Page/` | Identical to before |

## Left open

- [ ] **Card on a bare page** (new P1, light). `--l42-card-fill` is white and `.l42-card` has no border, so it only worked on a white themed canvas. A border or ring is a sitewide kit call, so I left it.
- [ ] **One overflowing list item** on `/results/css-theme/`. The system font wraps lines differently from Montserrat. Rewording that sentence fixes it. It is page content, outside this brief.

## Checks

- [x] No new P0 against "before".
- [x] `L42.test.mjs`: 47 passed, 0 failed.
- [x] `merge.mjs --gate-only`: `gate: ok`.
- [ ] Merge: the mastermind decides.
