# Index 3: honest layout, Sofia, textures (owner's voice decisions, Dec 1)

Figma file **Lew42 v3** `JYGQX0WaBO4HcGMZTkL2rx`. Page **Index 3** (183:955), master **Index 3 Root** 187:2. Card: [/framework/ai/2026/11/30/index-3-honest-layout-sofia-textures/](/framework/ai/2026/11/30/index-3-honest-layout-sofia-textures/).

Relayed by the voice app (the owner's own words are in the voice session `cloud-voice-mcp-tool-diet`); kept as relayed:

1. **Layout honesty.** Fill height is only allowed where it visibly reads as fill. A section set to fill that happens to match its hug height is misleading, because it breaks as soon as content changes. Audit every section and frame in Index 3 for vertical sizing and report fill/hug/fixed per section.
2. **Left / Right** (188:85): fixed height (1920×1080 is good), both halves fill, text vertically centred, so the layout speaks for itself. The owner just dragged it to a fixed height himself: read the current state first.
3. **Recent trips** (192:195): no equal-row fill. Image cards hug their natural aspect ratio; stretching crops photos badly (the tall, narrow bridge shot). **Isle of Skye** (191:151): a fixed-height "screenshot" frame (for example 1920×1080) with the main content clipped, showing a vertical scroll, designed so the fold visibly hints there's more below.
4. **Masonry:** don't match column heights by stretching. Generate the sections, then a deliberate final arrangement pass (aspect ratios, which section goes where) so there are no grey voids. Propose 2–3 arrangements as screenshots.
5. **Overnesting:** the Components section puts every specimen on its own white card. Let parts sit straight on the light-grey section using darken tokens (the `light` token is gone).
6. **Meet Sofia** (187:23) is the star of the page; keep it central. Replace its beige image-fill background with an on-brand subtle texture from the Textures page (271:2); the very subtle noise is a good candidate. Shift her shirt toward orange like Kwame's coat (check what the Sofia component set 222:229 allows).
7. **Textures page** (271:2): flag the off-brand ones; the watercolor-on-dark has a light-grey halo (bad background removal: re-cut it with Bria RMBG 3.0 over a gray backdrop and check it on magenta); try the splashes as true vectors with organic curves. Index 3 is a brand guide: only on-brand items.
8. **Sofia outfits** were never explored: a small outfit exploration (4–6 looks in brand colours, orange accents) as a new section, cheap generation only (under $2 total; check cost first).

Report in plain words, screenshots first. Screenshot before and after every change. Never call `figma.setCurrentPageAsync`.

## Split (decided by mastermind-index3-layout)

| Items | Who | Page |
|---|---|---|
| 1–6 (Index 3 itself) | new agent `minion-index3` (Opus): [index3-brief.md](index3-brief.md) | Index 3 only |
| 7 (Textures) | `mastermind-textures` (built that page) | Textures only |
| 8 + the orange-shirt variant for 6 | `mastermind-sofia-props` (built Sofia's poses) | Avatars only, adds variants to 222:229 |

The outfit section goes on the **Avatars** page beside "Sofia · at work" (261:597), not on Index 3: Index 3 is a brand guide of final, on-brand items, and an exploration is not final. Alternative: a section on Index 3 itself; it wins if the owner wants the guide to show options.
