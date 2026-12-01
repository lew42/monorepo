# Brief: Index 3 honest layout (items 1–6)

Budget: $20. Load the `minion`, `figma` and `figma:figma-use` skills first. Read [requirements.md](requirements.md) (the owner's 8 decisions; yours are 1–6) and [ext/Figma/doc/start-here-v3.md](/framework/ext/Figma/doc/start-here-v3.md) (the 13 rules and house habits). Log to your own `session.jsonl`; findings are `log` lines, not a findings file.

**File** `JYGQX0WaBO4HcGMZTkL2rx` (Lew42 v3), page **Index 3** (183:955), master **Index 3 Root** 187:2. You edit **only the Index 3 page**. Other agents are working at the same time on the Textures page (271:2) and the Avatars page (Sofia set 222:229): read them, never edit them. Never call `figma.setCurrentPageAsync` (address nodes by id with `getNodeByIdAsync`). The owner may be editing live: read the current state of each node right before you change it.

**Figma goes through Servex** (`call({tool:"figma", args:{tool:"use_figma", args:{fileKey, ...}}})`, `create_session` first; read `C:\Code\lew42\design\docs\figma\figma.md` for the page rules and traps). The file is claimed by other agents on other pages: pass `force: true` only for writes to Index 3. About 10 Figma calls a minute shared by every agent: batch edits into a few large scripts.

**The web twin follows you:** `mastermind-web-design-system` mirrors Index 3 on the web. For **each section you change**, log one line in your `session.jsonl`: `{"log":{"msg":"<section name> <node id>: <what changed, e.g. fill height → hug; became a 1920×1080 frame that clips and scrolls; specimens off their white cards, on darken>"}}`. When you finish, `send_to_agent` it one message naming your session.jsonl.

## Sections (from the web twin's map; check against the file)
- Column 1: Components masonry 195:154, Cards 190:2, Left / Right 188:85
- Column 2: hero "The long road north" 187:6, **Meet Sofia 187:23**, Contact us 188:2
- Column 3: Lists 191:2, Isle of Skye app 191:151, Recent trips 192:195

## Do, in this order
1. **Shoot the whole root before anything** (save `shots/before-root.png` in your task folder), then **audit** (decision 1): for every section and every frame inside it, its vertical sizing (fill / hug / fixed) and whether it is honest: a fill whose height equals its hug height is a lie. One table in `report.md` (section · frame id · now · should be · why). Fix every dishonest one as you go through 2–6.
2. **Left / Right 188:85**: fixed 1920×1080 (keep the owner's fixed height if he already set it near that), both halves fill height, text centred vertically.
3. **Recent trips 192:195**: remove equal-row fill; each image card hugs its photo's natural aspect ratio (read the image's real size; scale mode Fill, never Crop). **Isle of Skye 191:151**: a fixed-height frame (about 1920×1080 or the width it has), clip content, the app's content runs past the bottom edge with a visible scrollbar and a fade or a cut card at the fold so a reader sees there is more below.
4. **Components 195:154**: stop wrapping every specimen in its own white card; parts sit straight on the light-grey section; use `darken` (Color Mode) where a part needs a ground. The `light` token no longer exists: anything bound to it is broken, rebind it.
5. **Meet Sofia 187:23**: stays the centre of the page. Replace the beige image-fill background with a texture from the Textures page 271:2 (the very subtle noise first; copy the image fill hash, don't move nodes off that page). The orange shirt: `mastermind-sofia-props` is adding an orange-shirt variant to set 222:229; I will message you its id. Don't wait for it: do everything else, swap the variant when it arrives.
6. **Masonry pass (decision 4)**: no stretching to match column heights. Build **2–3 arrangements** (which section in which column, using their real aspect ratios, no grey voids) as duplicates of the root in one auto-layout frame `Arrangements (proposal)` beside the master on Index 3 (never a Figma Section; never delete, archive). Pick the best, apply it to the master 187:2, say why in one line; the others stay for the owner to compare. Screenshot each.

## Done means
- `shots/` in your task folder: before and after for every section you touched, each arrangement, and the final root; you looked at every one at 1:1 (cropped heads, voids, clipped text).
- `report.md`, one screen, screenshots first: the audit table, what changed per decision, the arrangement you picked and the alternatives.
- Commit your task folder by exact path (`git add <paths>`; never `git add .`, never stash). Then `close_task` with outcome and evidence.
- A fresh reviewer will check it after you; I'll start it.

Never: kill or restart the dev server, drive the owner's tabs, `git stash`, delete a Figma node (move it to the Archive page instead).
