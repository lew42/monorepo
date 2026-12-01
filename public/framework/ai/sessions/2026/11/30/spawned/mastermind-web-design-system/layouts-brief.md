# Brief: the seven test screens, rebuilt in the web design system

Budget: $12. Model Sonnet. Parent: mastermind-web-design-system (send it one line when done, or when blocked).

## The ask (the owner, Dec 1)
"We need that website up and running, the new design system using the framework, rendering real-time pages, so that as I'm talking you can spawn agents to create stuff and I can see it come to life in real time." Your part: the **Layouts** page, so the owner sees Figma vs web side by side with comparable step counts.

## What exists (read these first, in order)
1. `C:\Code\lew42\monorepo\public\framework\lew42\readme.md` — the components, the JSON node format, Scale/Color modes. Every component file's top comment lists its props.
2. Design repo `C:\Code\lew42\design\docs\research\other-design-systems\readme.md` and `lew42-v3.md` beside it — the seven screens, how a step is counted, the Figma result (287 steps, 12 hand-made frames).
3. The live index at http://design.localhost/system/ and its `public/system/page.jsonl` — an example `part-view` line using `/framework/lew42/L42Part.js`.

## Deliverables
1. **`C:\Code\lew42\design\public\system\layouts\`**: a `page.js` (copy `public/system/page.js`, path `/system/layouts/`) and a `page.jsonl` with a title line, then **one `part-view` line per screen**, added one at a time so the page fills in live (the owner may be watching). Write each line with `node C:\Code\lew42\monorepo\.claude\hooks\append.mjs <page.jsonl> <lines.json>` (hand-writing .jsonl is blocked by a hook). Each screen is `{"is":"screen","width":500|1000|1920,"label":"M1 Contact · web · N steps","children":[...]}`.
   - M1 Contact/sign-up, M2 Settings, M3 Feed (500 wide); T1 Master-detail, T2 Panel stack (1000); D1 App shell, D2 Marketing (1920). Same content as the Figma screens.
   - The kit: one more part showing every component used.
   - One M2 copy in Dark (`"mode":"dark"` on the screen).
2. **Figma side by side**: the Figma screens are in file `mbrmBzWyCVdvxwKj9OHkNo`, page `5:5`: M1 `10:5`, M2 `10:104`, M3 `10:214`, M2 dark `11:2`, T1 `11:14`, T2 `11:116`, D1 `12:31`, D2 `12:189`. Fetch each with the figma MCP `get_screenshot` (read-only; never switch pages, never edit that file; call `create_session` first), save to `public/system/layouts/figma/<id>.png`, and put each beside its web screen (a `cols` node: the web screen, then `{"is":"image","src":"/system/layouts/figma/<id>.png"}` with a small label). If Figma refuses, say so on the page and go on.
3. **Step counts**: a node script `C:\Code\lew42\design\tools\count-steps.mjs` that reads `public/system/layouts/page.jsonl` and counts, per screen, components placed (nodes), props set, text strings, and hand-made frames (wrapper nodes: stack, cols); print a table and the total vs Figma's 287. Put the numbers in each screen's label and a summary card at the top of the page (that card is a `part-view` too).
4. **Shots**: `node C:\Code\lew42\design\tools\system-shots.mjs layouts` writes 500/1000/1920 × light/dark and prints any overflow. **Open and look at each png** and fix clipping, overflow, buttons sticking out, text wrapping letter by letter. Repeat until clean.
5. Commit in the design repo by exact path (`git -C C:\Code\lew42\design add <paths>; git commit`), after each working screen. Never push.

## Fences and rules
- You own `C:\Code\lew42\design\public\system\layouts\` and `tools\count-steps.mjs`.
- A component that can't do what a screen needs: fix it in `C:\Code\lew42\monorepo\public\framework\lew42\` (you own those files for this run; the parent will not edit them while you run and will send you defects it finds instead). Keep the fix general, update the file's top comment and the readme table if a prop is added, `node --check` every file, commit by exact path in the monorepo, and check http://monorepo.localhost/framework/ still loads.
- No fixed heights; text fills its column; one primary button per screen; white cards on gray; panels 0 pad 0 gap.
- Never kill or restart a server, never drive the owner's browser tabs, never `git stash`, never push. Don't write the owner's name into files.
- Log progress lines with the servex `log` tool to your own task folder. When done: one message to the parent with the URL, the step table, and anything left open.
