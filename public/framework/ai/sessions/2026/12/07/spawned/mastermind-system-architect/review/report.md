verdict: fix
1. [fix] The new Instructions page can't be reached from the System tab (navigation 1). The System tab is a built-in that `ai/page.js route()` answers itself, and `AIOverview.js:27` `SYSTEM_PARTS` hard-codes its sub-pages without `instructions`. So the nav lines added to `system/page.jsonl` are never read. shots/…-ai-system/1920.png and 3440.png show no link to Instructions, and the sidebar under AI shows only "Task queue". The owner asked for "a page the owner can open", and today only a typed URL opens it.
2. [fix] `public/framework/ai/system/page.jsonl` has the same `{"file":"instructions/page.jsonl","nav":…}` line twice, plus a third `instructions/` line (diff, last three lines). Use one line.
3. [fix] `public/framework/ai/doc/files.jsonl` gains a stray `{"file":"../page.js","nav":{"title":"AI",…}}`, which lists the AI page itself as a doc file. Nothing in the task asks for it. Remove it, or say why it is there.
4. [fix] A fresh agent can't continue from this task folder alone. The mastermind's folder has no `requirements.md`: the owner's five asks exist only in the first message of transcript `98848402…`, and `session.jsonl` has no outcome. Write the brief to `requirements.md`, and record which branch carries each ask: map and compaction on `worktree/qf-1`, readme rule on `qf-3`, Focus and long-poll on `qf-2`.
5. [fix] A stale label: `Servex/readme.md:68` still reads "what each role loads: [agent-context](…/system/instructions/readme.md)". Rename the link "the instructions map", as the other relinked files do.
6. [note] Requirements 2 (readme rule) and 5 (UI focus and long-poll) are not in this diff. They sit unmerged on `worktree/qf-3` (`26c5ab39a1`, `502d4d3662`) and `worktree/qf-2` (`e58d3ebd20`). Review and merge them on their own before the report to voice-app calls them done.
7. [note] Instructions page, 1920 and 3440: one narrow text column (widest_text 622 at 1920) leaves the right half of the main area empty (empty 0.587 at 1920, 0.725 at 3440). It runs 7.5 screens tall (flow share 7.538), and its 7-column table is squeezed into about 620px. Wide tables in a doc page should get the full width. The table itself is not visible in the given shots.
8. [note] The new `reminder_text()` line about the brief (`Agents.js:1414`) has no check in `role-system.test.mjs`. Add one assert: a fake with `task:{brief,dir}` gets "Your brief: …".
9. [note] `compaction.md` rule 6 prices a cold 300k wake at "about $1 on Sonnet", but masterminds run on Opus (architect tier). State the Opus cost too.
10. [note] `ai/doc/readme.md`'s Maps row says the instructions map lists "what it costs in tokens", but the map has no token figures. Its own table says context size by source is "not logged".
11. [note] System tab at 1920: the last band is 1278px with ink 0 (big_empty), an empty area below the cards. This comes from before this diff.

Widths given: 400, 1200, 1920, 3440 for both pages (`ai/system/` and `ai/system/instructions/`).

## Requirements
- 1 "Map where instructions come from, per kind of agent, verified against code … one map, one home … make it a page the owner can open" — partly. The map is rewritten and moved to `ai/system/instructions/readme.md`, with every row cited file:line, including the design repo, cloud and voice seats. It opens at /framework/ai/system/instructions/ (shots/…-instructions/1920.png), but no page links to it (finding 1).
- 2 "The README rule … mechanically enforced where possible" — not in this diff. The map answers the yes/no per kind; the hook is unmerged on qf-3 (finding 6).
- 3 "Roles and SOP … list the roles … shared standard operating procedure. Fold duplicates" — yes. `Servex/agents/roles/readme.md` now has a 9-step shared procedure and rows for the cloud voice and text agents and the local voice seats; the retired rows are listed once.
- 4 "Compaction: review … say what works and what to change" — yes. The mastermind's compaction line is raised to 300k (`roles.js MASTERMIND_COMPACT`, tests updated), the reminder now names the brief (`Agents.js:1414`), and a new "Agents Servex does not compact" section covers tabs, cloud agents and the front desk.
- 5 "Updates and UI context (focus, less noise, never forget updates)" — not in this diff. The scope cut is noted in `Servex/agents/doc/jobs.md`; Focus is on qf-2 (finding 6).
- Class question: the diff changes `Agent.reminder_text()` and adds no class. Live agents show on /framework/servex/ — yes.

## Page structure
- page 1 — yes — shots/…-instructions/1920.png: the title "Instructions" and the intro say what the page is.
- page 2 — yes — it is one root flow (layout.json bands: page-title-row, flow).
- page 3 — no — the intro buries "Where each kind of agent gets its instructions" behind file:line chips; there is no one-screen summary before the 7.5-screen table (finding 7).

## Navigation
- navigation 1 — tabs (the AI tab strip), a sidebar.
- tabs: the SYSTEM tab is marked active on the Instructions page — yes — 1920.png top band. tab_rows 1 at every width.
- reachable from its parent — no — the System tab has no link (finding 1).
- sidebar — no Instructions entry — 1920.png left column.

## Layout
- one root container — yes — bands: title row + one flow.
- uses the width at 1920 — no — empty 0.587, text column 622px (finding 7).
- 3440 — no — empty 0.725, the same 640px column.

## Sizing
- reading measure for prose — yes — widest_text 622 at 1920.
- tables sized to their content — not visible in the shots; probably squeezed (finding 7).

## Wrapping
- headings — the h2 wraps to 2 lines at 400 ("1. Roles and starts → what each loads"); acceptable on mobile.
- tab_rows 1 at 400, 1200, 1920 and 3440 — yes.
- overflow_x false at every width — yes.

## Spacing and padding
- left_stack p 54px at 1920, 90px at 3440, 16px at 400 — yes, in line with the other pages.
- vertical rhythm between paragraphs — yes — 1920.png: even gaps between the bold lead paragraphs.

## Colour and contrast
- body text on the gray page — yes — 1920.png, dark text on light gray.
- code chips readable — yes.
- link underline in the accent colour — yes.

## Flow
- the most important thing first — no — the intro and section 1 open on code chips; the table, the yes/no readme-rule list and "fragile" are further down. A three-line summary should come first: who gets what, and which agents miss the readme rule.
- one takeaway per section — yes.

## Words
- content 1 (plain sentences) — mostly — the intro is plain, but section 1 is dense with `file:line` chips mid-sentence (1920.png, middle band). That is fine for agents and heavy for the owner.
- content 3 (no history in a readme) — yes — the "(branch)" notes and the dated history are gone.
- the roles readme — yes — each procedure step is one line plus a link, with no restated rules.
- stale words — no — `Servex/readme.md:68` "agent-context" (finding 5).
