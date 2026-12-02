# Brief: the padding page (design.localhost/layout/padding/) and the sizing doc

Budget: $8. Load the `minion` skill first, then the `page` skill and the `css` skill. UI work: look at your own shots.

## Why

The owner wants one simple answer to padding that they can look at (voice-app, 2026-12-01): "one default pad token (container-query + clamp) that every padded container uses", shown live. Agents and people should not pick between seven size tokens per box. The decisions below are made; you build and measure, you don't re-decide. If a measurement says a decision is wrong, log it and tell me.

## Read first (past work, reuse it)

- `C:/Code/lew42/monorepo/public/framework/framework.css`: lines 236–325 (today's `--pad`, `--gap`, `--flow`, `--pad-card`, and why each was measured that way) and 398–411 (the body font ramp).
- The earlier padding studies, skim only: `public/framework/styles/system/studies/padding/` (page.js, one-rule/), `public/framework/styles/system/studies/spacing/nesting/page.js`, `public/framework/design/layout/doc/space.md` (first screen), `public/framework/ai/sessions/2026/09/30/padding/owner-words.md` (the owner on % padding vs containers). Reuse any demo code that fits; say in the log what you reused.
- The proposal page this belongs to: `C:/Code/lew42/design/public/results/css-theme/page.jsonl`, section 8 (sizing). Its `demo.js` shows how a design page adds live JS.

## Decisions (made; build them)

1. **One token.** Every padded box (section, card, panel) uses one pad token: `clamp(1rem, 4cqi, 4rem)`. Minimum 16px, 4% of the nearest container's width, maximum 64px. In the kit today it is `--l42-pad` (phase 1, being built now in the same worktree); the next phase moves it into framework.css as `--pad` and `--l42-pad` becomes `var(--pad)`. The page reads the real token (`padding: var(--l42-pad)`), never a copy of the formula.
2. **Variants: none yet.** A wide section is already roomy, because it is wide, so there is no "roomy". One candidate, `tight` (half the pad, for dense rows: table cells, list rows, toolbars), is listed on the page as "if it earns it", not built.
3. **The Figma ½/1/2/3/4 size steps are not a choice on the web.** They stay only inside components (an icon's gap to its label, a label above a field, heading ratios), later mapped to the framework's four gap rungs (`--gap-*`, framework.css after line 325). A page never picks one.
4. **Units.** `rem` for the minimum and maximum (stable: it follows the reader's browser setting and zoom, and ignores a box's local font-size); `cqi` for the slope (the box's container); `em` only for things that must grow with their own text (an icon, a button's inner padding, a heading's margin).
5. **The type ramp** is the body font-size in framework.css:411, `clamp(0.875rem, max(0.82rem + 0.15vw, 0.58rem + 0.35vw), 1.125rem)`. `html` stays at the browser's 16px, so `1rem` is always 16px; the responsive size is on `body`. Computed: 14px up to about 590px wide, rising to 16px at 1920, then faster to 18px at about 2490, 18px beyond. Verify these by measurement and print the table.
6. **Open, say so on the page:** the kit has a second type ramp today (`--l42-s`, from cqi). One ramp must win in the next phase. Recommendation to print: body text stays on the screen ramp (one reading size per screen, whether in a sidebar card or the main column); headings get a cqi clamp so a big title shrinks in a narrow card. Alternative: everything on cqi (text in narrow columns shrinks too).
7. **Section-specific styles** (one short rule): a one-off section style is fine as a page-scoped rule (its selector starts with the page's own class; it reads only tokens; no raw colours, no px spacing). An inline style is only for a value computed from data. It becomes a shared class when a second page or section needs it; the duplicate lint catches the copy.

## Build

**Where:** design worktree `C:/Code/lew42/worktrees/design-css-theme` (branch `task/css-theme-phases`); its `public/framework` is a junction to the monorepo worktree `C:/Code/lew42/worktrees/qf-4`. Another worker (phase 1) is editing l42.css, L42*.js and lint in qf-4 and tokens files in design. **Your fence:** design `public/layout/**` (new), plus one child line in the parent that declares `/layout/` if the router needs it (look at how `/results/` is declared and copy that); in qf-4, a new `public/framework/styles/doc/sizing.md` and one link line to it in `public/framework/styles/readme.md`. Commit by exact path on those branches. I merge.

**The page, level 1 first** (one screen at 1920×880):
1. The answer in one sentence: "Every padded box uses one token: at least 16px, 4% of its container, at most 64px."
2. The live strip: the same small card (a title and two lines) in containers 300, 500, 1000, 1920 and 3440px wide. Each container is a page-scoped box with `container-type: inline-size` and a fixed width; wide ones sit in a horizontal scroller at true size (don't transform-scale; that hides the real numbers). Each card prints its own computed padding, measured live with `getComputedStyle` and kept current with a ResizeObserver.
3. Nested: a section 1000 wide holding a card holding a card; each prints its padding. (Only boxes that are containers change what's inside them; say which ones are.)
4. The formula, as a short CSS snippet, and where it is defined; how a theme nudges only the limits (`--l42-pad-min`, `--l42-pad-max`).

**Level 2, below or one click down:** the table of the type ramp (decision 5) at 320/500/1000/1920/2490/3440; rem vs em vs cqi (decision 4) in three lines; the pitfalls, one line each: a `font-size` set on a container rescales every `em` inside it; a box can't query its own size (its own `cqi` reads the container above it); `cqi` with no container reads the viewport; `container-type` traps `position: fixed` children; the size steps (decision 3); variants (decision 2); section-specific styles (decision 7); the open type-ramp choice (decision 6).

**The doc** `styles/doc/sizing.md`: the same content as level 2, as the framework's source of truth, linking the page. Under a screen.

## Check

- Lint P0 must be 0, at 500/1000/1920/3440, light and dark: `node C:/Code/lew42/worktrees/qf-4/public/framework/lew42/lint/lint.mjs http://design.localhost/layout/padding/ --widths 500,1000,1920,3440 --modes light,dark --framework C:/Code/lew42/worktrees/qf-4/public/framework --site C:/Code/lew42/worktrees/design-css-theme/public`. `--site` is being added by the phase-1 worker; if it is not there yet when you need it, wait for its commit (`git -C C:/Code/lew42/worktrees/qf-4 log --oneline -5`), and build meanwhile.
- The printed pad values should read 16/20/40/64/64 once phase 1's token is in (check `grep -n "l42-pad:" C:/Code/lew42/worktrees/qf-4/public/framework/lew42/l42.css`). Before that they read the old Scale mode; say which you measured.
- Shots at 1920×880 and 3440×1240, the top and after one scroll, into `C:/Code/lew42/monorepo/public/framework/ai/sessions/2026/12/01/session-d4300f68/css-theme-phases/shots/padding-*.png`, using the same routing as the lint (read `lint/L42Lint.mjs` for how). Open each shot yourself and write one line per shot on what you saw.

## Deliverable

Commits on both branches; `log` lines in your task.jsonl (what you reused, the measured table, the shot lines); end your turn with one line naming the page URL and the doc.

## Never

Never kill or restart the dev server. Never drive the owner's tabs. Never `git stash`. Never push. Never edit outside the fence; never touch l42.css, L42*.js or lint (the phase-1 worker's).
