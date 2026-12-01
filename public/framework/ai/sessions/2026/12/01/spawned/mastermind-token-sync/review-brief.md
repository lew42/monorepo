# Review: token sync (Figma ↔ web)

Budget: $3. Load the `review` skill. One pass, then stop. Never kill or restart a dev server, never drive the owner's tabs, never `git stash`, never push.

**The owner's ask (Dec 1):** Figma and the web stay twins without drifting. Build a token sync: (1) export every Lew42 v3 variable (read-only) to the design repo's `figma/tokens.json`; (2) `tools/tokens-diff.mjs` compares it with l42.css both ways, published live at design.localhost/system/tokens/ ("Figma ↔ web" section, status badge); (3) `tools/tokens-gen.mjs` writes l42.css's token block between `/* tokens:begin */ … /* tokens:end */`, applied only on real drift, keeping /system/ lint P0 0 and L42.test.mjs green; (4) docs + a test.

**What was done:** design repo commit 56ac2ff (C:/Code/lew42/design): `figma/tokens-export.js`, `figma/tokens.json`, `public/system/tokens/TokenSync.js` (the class), `TokenSync.test.mjs`, `FigmaSync.js` (the page section), `tools/tokens-diff.mjs`, `tools/tokens-gen.mjs`, docs `docs/ui-kit/lew42-v3.md` "Tokens come from Figma". Monorepo commit 65a33dbbf3 (merged 88bf5c4e9): `public/framework/lew42/l42.css` token block + `readme.md`. Drift found and fixed: `--l42-size-0-75` and `--l42-small` at Mobile were 10.5px, Figma says 11px.

**Check, with proof (a number, a command output or a screenshot):**
1. `node tools/tokens-diff.mjs` and `node public/system/tokens/TokenSync.test.mjs` in the design repo: what do they print?
2. Open http://design.localhost/system/tokens/ headless (`mcp__site__shot` or Playwright) at 500 and 1920: is the "Figma ↔ web" section readable, the badge clear, and does it say "In sync"?
3. Read the generated block in l42.css (top) and the hand-written rules right after it: anything a reader would misread, or a token whose value changed other than size-0-75/small at Mobile? (`git show 65a33dbbf3 -- public/framework/lew42/l42.css`)
4. Is the "change it in Figma, export, run gen" path in the docs complete enough for a cold agent?

Write findings as `log` lines in your own task.jsonl and end with a one-screen verdict: ship as is / fix X (name the file:line and the exact fix).
