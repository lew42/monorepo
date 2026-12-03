verdict: fix
1. [fix] The page's headline overstates the hole. It says the browser fallback "skips every check", but section 3 says it "runs only the schema check", and the code agrees with section 3 for pages: `Server/plugins/SocketServer/Append.js:111` runs `check()` on every `page.jsonl` line. The fallback skips *all* checks only for numbered `item: true` batches to task and session files. One sentence fix: "the fallback skips the live-item check (and every check for task and session files)".
2. [fix] The spike is still marked "pending" (section 8), but phase 2, use cases D and E, and the "Script" box in the diagram all rest on `Page.open(url)` working in plain node. Either land `spike.md` and link it, or label D and E "unproven".
3. [fix] Ask C (how code gets in) is thin. It covers transport (a child process per call, code on stdin), but not state between calls. The proposal implies no REPL; it should say so in one line, with the tradeoff. Permissions get one risk bullet only.
4. [note] Ask 1 (the item system is general, not just pages) is never stated outright. A one-line example (a task, a session, a card on the same `Item`) would cover it.
5. [note] Ask A (one tool registry) is answered only in a parenthesis in section 4 ("already one list"). It needs a line, with its `file:line`, in the Decisions table.
6. [note] Shape risk: `accept()` in the dev server means each dev server must replay `Page` in node and hold its own warm cache. The cache stays correct because `live_root` re-checks the file signature (`Servex/agents/page_tools.js:1009`), but the check and the append are not atomic across two processes. A line can slip in between them. Name that under "Last line wins", or keep a single writer (Servex) and make the dev server's fallback only queue the lines.
7. [note] Too long for an owner with little time: eight sections, plus a seven-row, four-column Decisions table. At 1920 the top band is a 560px text column beside an empty half of the screen (shot below).

Widths given: one headless shot at 1920 (`mcp__site__shot`, taken by me as the brief asks).

## Requirements
- A "one tool registry" — thin — section 4, Servex row: "(already one list for /mcp, /mcp/remote and spawned agents)"; nothing more
- B "roles: the item tool vs a JS tool; what JS really gains" — yes — Decision 2, and the bullet "gains loops and conditions, nothing else"
- C "transport, state between calls, permissions, security" — thin — the transport is in Decision 2 and phase 4; state between calls is missing; security is one bullet in section 6
- D "every write path, one data path" — yes — the diagram's Today column and the "Whole-file rewrites" risk; the full table is in map-stores.md
- E "the same API everywhere, only the Store differs" — yes — it is the centre: the title, the diagram, phases 1–2
- 1 "the item system is general" — no — never stated in plain words
- 2 "the multi-step flow with a real example" — yes — use case A, run on 2026-12-02, session.jsonl lines 62–65
- 3 "arbitrary instances, how classes register" — yes — Decisions 4 and 5
- 4 "template: yes or no" — yes — Decision 6: one mechanism, no new word
- 5 "five use cases with files, code and the line that lands" — yes — section 2, A to E; D and E depend on the unfinished spike
- 6 "the real-time path end to end" — yes — section 3, with the "Touches / Leaves alone" table per phase
- 7 "what goes where" — yes — section 4
- Short and visual: "one diagram, then decisions, then examples" — partly — the order is right, but it runs to eight sections
- Class page for a new class — n/a — this is a proposal, and the diff adds no class

## Spot-checks (brief question 2)
- "The check is try_line on the live item" — **right** — `Servex/agents/page_tools.js:1030` (`try_line` replays the line on the live root and throws `Refused`); used before the append at `:1550` and `:1781`; the live root is cached and re-checked by the file signature at `:1009`
- "The browser fallback skips the check" — **half right** — `Store.js:462` posts to the entry point and appends through `deliver` only if Servex does not take the line. `Append.js:111` still runs the schema `check()` for every `page.jsonl` line, and skips it only for `item: true` batches to non-page files. No live-item check runs anywhere in the fallback. Section 3 has it right; the headline doesn't.
- "Item.foreign drops child lists" — **right** — `public/framework/core/Item/Item.js:720-727` builds the class from `item.data` (minus `content`) and `id` only; the item's `List` children are never passed on
- "Replay mutes only the save (Item.js:391)" — the line is cited loosely: `:391` is `call_line`, which runs the method with `Item.calling++`. The claim itself holds: the method really runs on replay.

## Soundness (brief question 3)
- The real-time path is safe: every phase leaves the watch → `Tail` → socket → tab replay path untouched, and phase 1 changes only who calls the check. Agreed.
- A simpler option was missed: **keep one writer.** The dev server's fallback could queue (the `Outbox` already does) instead of checking, and replay the queue to Servex when Servex comes back up. Then no dev server needs a node `Page` cache, and there is no race between two checkers. It costs nothing when Servex is up, and it fits "Servex down" being rare. Worth one row in the Decisions table.
- "Agents die with the dev server" (Decision 3, its alternative) is asserted without evidence; fine for a default.

## Page structure
- page 1 — yes — shots 1920: the title says what it is ("one Item, one Store per place (proposal)")
- verdict first — yes — the bold first line gives the answer

## Navigation
- techniques — none beyond the site's breadcrumb and top bar; n/a

## Layout
- the top band uses the width — no — shots 1920, top band: a ~560px text column with the right half empty, while the diagram below spans the full width

## Words (brief question 4)
- Plain enough — mostly. The bullets under the answer are good.
- **Worst part: the Decisions table (section 1).** Seven rows of four wide cells, each with nested clauses (row 5's "Lowercase data words vs class names: rather than a naming law, `register` warns…"). Suggested cut: drop the "alternative" column to one short clause per row, or move it under a "Details" link. Fold rows 4, 5 and 7 into the phase-3 line, since they are the "Types" phase. That halves the table, and the owner reads only rows 1–3, the actual decisions.
- Section 8 (Evidence) could be a single line linking the study folder.
