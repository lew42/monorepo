verdict: fix
1. [fix] The task folder has no `requirements.md`, no task log and no outcome: only `past-work.md`, `session.jsonl`, `review/` and `shots/`. The owner's ask isn't written down anywhere in the folder (it's not in the spawning voice session's `owner_words` either; only the spawn title survives, cut off at "posts.js manife…"). So a fresh agent can't continue from this folder, and this review can't check the post against the owner's own words. Write the brief and the owner's sentence into `requirements.md`, then log the outcome (commit `84c90a26f6` on `worktree/qf-5`).
2. [note] At 3440 the post's only exhibit, the grid-vs-flex table, is pinned beside the title (`shots/…/3440.png`, top band), next to section 1's text. The prose introduces it in section 2 ("I measured both in a 1000px container:"), which is several screens further down. This is the blog's designed behaviour (pin the first exhibit above 130em, `blog/doc/reading-page.md`), and the caption makes the table readable on its own. But here the reader sees a result before the question it answers. A post whose first exhibit sits deep in the text may want to opt out of the pin. That would be a blog-wide change, not this post's.
3. [note] At 1920 the exhibit track to the right of the prose is empty for the first screen: `empty 0.59`, `bands` blog-read ink 0.41 at 1200. The post has one exhibit and its code listings are narrower than the prose, so the readme says they stay inline. The empty track comes from the post's content and is correct under the blog's rules. It isn't a defect of this diff.
4. [note] The main tree (`compliance/dev`) holds stray server-written records for the unmerged url: untracked `public/blog/framework/css-sizing-is-weird/{failures.jsonl,files.jsonl}` and a modified `public/blog/framework/files.jsonl`. Someone loaded the url on the main site before the merge. They're harmless, and the merge supersedes the `files.jsonl` line, but `failures.jsonl` will sit untracked after the merge.

Widths given: 400, 1200, 1920, 3440 (one page, `/blog/framework/css-sizing-is-weird/`).

## Requirements
- 1 "Write a new blog post in this monorepo's blog" — yes — `post.md` (166 lines, 1750 words) renders at all four widths, `shots/…/sheet.png`
- 2 "follow public/blog conventions, readme and structure doc" — yes — the four steps in `blog/readme.md` are all done: a `posts.js` entry, the two-line `page.js`, `post.md`, and the `meta.mjs` outputs (`index.html`, `feed.xml`, `sitemap.xml`, `words.js`); the table is wrapped in `<figure class="blog-exhibit">` as the readme asks
- 3 "posts.js manife…" (the rest is cut off) — partly — the manifest entry is present; the ask can't be checked any further because `requirements.md` is missing (finding 1)
- class shown live — n/a
## Page structure
- page 1 (title says what it is) — yes — `shots/…/1920.png`, top band: breadcrumb, h1, date, read time, lead
- page 2 (one root container) — yes — `layout.json` 400: one band, `blog-read`
- page 3 (most important first) — yes — the lead names all three traps before the body
## Navigation
- navigation 1 — a sidebar (blog rail), an on-this-page toc rail, a bottom rail at 400, a drawer (AI)
- sidebar marks the current page — yes — `1920.png`, left: "CSS sizing is weird…" highlighted under Framework
- toc reaches every section — yes — `1200.png`, right: 1–3, the three sub-heads, and Rules of thumb
- bottom rail at 400 — yes — `400.png`, bottom band
## Layout
- prose at a reading measure — yes — `layout.json` widest_text 597 at 1200, 640 at 1920, 720 at 3440
- roughly 2:1 at 1920 — yes — prose plus an exhibit track plus the rail; the track is empty (finding 3)
- no voids — no (note) — `1920.png`, right of the prose; empty 0.59 (finding 3)
## Sizing
- no overflow — yes — `overflow_x false` at every width
- exhibit width — yes — `3440.png`: the table is about 500px wide in a track of about 1500px, with no max-width cap, per `blog.css`
## Wrapping
- headings wrap cleanly — yes — the h1 wraps to 3 lines at 400, 1200 and 1920; the section 1 h2 wraps to 2 at 400; no orphans
- nothing wraps that shouldn't — yes (post) — the toc links wrapping 2–3 lines and the drawer-rail buttons at `lines 3.2` are shared chrome, the same on every post
## Spacing and padding
- left edge — yes — `left_stack` h1 and p align at 16 (400) and 38 (1200)
- rhythm — yes — `1920.png`: even gaps between h2, paragraph and code block
## Colour and contrast
- text contrast — yes — `1920.png`: dark text on a light grey ground; the lead is muted but readable
- code chips — yes — the inline `padding-top: 4%` chip is legible at 1200
## Flow
- the reader moves down without a jump — no (note) — the 3440 pin puts section 2's table at the top (finding 2); 400, 1200 and 1920 flow in source order
## Words
- content 1 (says what it is at once) — yes — the title and lead name the three traps and the payoff ("the fixes")
- content 2 (plain sentences, explained from the basics) — yes — terms are defined before use: containing block, `cqi`, the three `flex` values
- content 3 (short paragraphs) — yes — the longest paragraph is about 60 words (section 3's "To make an element a size container…")
- claims are backed — yes — the measured numbers (10/30 vs 40/40, twelve cards at 83px) match the mastermind's log line of 03:17; the spec points (padding resolves against the containing block's inline size, a flex item's containing block is the flex container, the `cqi` fallback is the small viewport) are correct
