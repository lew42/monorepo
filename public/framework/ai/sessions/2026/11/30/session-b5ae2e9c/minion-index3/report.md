# Index 3: honest layout, Sofia, textures (items 1–6)

Figma file **Lew42 v3**, page **Index 3** (183:955), master **Index 3 Root** 187:2.

![Index 3 Root, final](shots/final-root.png)

Before: [shots/before-root.png](shots/before-root.png)

## Screenshots, before → after

| Section | Before | After |
|---|---|---|
| Whole root 187:2 | [before-root](shots/before-root.png) | [final-root](shots/final-root.png) |
| Meet Sofia 187:23 | [before-meet-sofia](shots/before-meet-sofia.png) | [noise, subtle](shots/meet-sofia-noise-subtle.png) → [noise, stronger](shots/meet-sofia-noise-stronger.png) → [plaster + orange shirt (final)](shots/final-meet-sofia.png) · [1:1 noise crop](shots/meet-sofia-noise-compare-1to1.png) |
| Left / Right 188:85 | [before-left-right](shots/before-left-right.png) | unchanged (the owner had already set it) |
| Recent trips 192:195 | [before-recent-trips](shots/before-recent-trips.png) | [after-recent-trips](shots/after-recent-trips.png) |
| Isle of Skye 191:151 | [before-isle-of-skye](shots/before-isle-of-skye.png) | [after-isle-of-skye](shots/after-isle-of-skye.png) |
| Components 195:154 | [before-components](shots/before-components.png) | [after-components](shots/after-components.png) |
| Contact us 188:2 | [before-contact](shots/before-contact.png) | [after-contact](shots/after-contact.png) |
| Cards 190:2 | [before-cards](shots/before-cards.png) | [after-cards](shots/after-cards.png) |
| Image Card masters 186:611 (Cards page) | n/a | [after-image-card-masters](shots/after-image-card-masters.png) · [Scale page instance](shots/after-scale-page-image-card.png) |

## 1 · Audit: vertical sizing

Rule (the owner's decision): fill only where it visibly reads as fill, fixed for left/right pairs, hug everywhere else.

| Section | Frame | Was | Now | Why |
|---|---|---|---|---|
| Root | 187:2 | hug | hug | honest |
| Column 1 | 187:3 | **fill** (= its hug height) | hug | the fill was a lie |
| Column 2 | 187:4 | hug | hug | honest |
| Column 3 | 187:5 | **fill** | hug | it was stretched to Column 1's height through Recent trips |
| Components | 195:154 + 4 masonry columns | hug | hug | honest |
| Cards | 190:2 + 3 masonry columns | hug | hug | honest |
| Left / Right | 188:85 | fixed 1920×1080, halves fill | same | already right: a fixed pair whose halves visibly fill |
| The long road north | 187:6 | hug, min 960 | same | a declared minimum height for the hero band |
| Meet Sofia | 187:23 | hug, min 960 | same | same as the hero |
| Contact us | 188:2 | hug 952; image **fill** to the form's height | fixed 1920×1080; image and form card fill; form centred | it is a left/right pair, so it is fixed like Left / Right |
| Lists | 191:2 + 3 columns | hug | hug | honest |
| Isle of Skye | 191:151 | hug 865; sidebars fill | fixed 1920×1080, clips; sidebars and Main fill | a screenshot frame: every fill is inside a fixed frame |
| Recent trips | 192:195 | **fill, grow 1** | hug | it stretched to fill the column |
| Recent trips lists | 192:196, 192:261 | **fill** | hug | same |
| Recent trips cards (6) | 192:203 … 218:73 | **fill, grow 1** (equal rows) | hug | the rows stretched and cropped the photos |

Scan after the fixes: the only fill heights left under 187:2 are the halves of Left / Right, Isle of Skye's sidebars and Main, and Contact us's two halves, all inside fixed frames. Nothing grows vertically.

## 2–5 · What changed

- **Left / Right:** the owner had already made it fixed 1920×1080 with filled halves and centred text. Nothing to change.
- **Recent trips:** no equal-row fill. Every photo is 1200×800 (3:2) and now shows whole: desktop cards are 1200×357 (photo 536×357), and the mobile list uses the Vertical variant (photo 500×333). An instance can't override an image's height, so with the parent's approval I changed the **Image Card master set 186:611** on the Cards page: the image is locked to 3:2 with fill width on both variants, so each card hugs max(photo, body). This is the owner's decision 3, applied at its root. Old values are logged in session.jsonl so the change can be undone by hand. Instances checked: 14 on Index 3, 1 on Scale; none broke.
- **Isle of Skye:** a fixed 1920×1080 frame that clips its content. Main gained two rows of photo cards, so the app's content (1870 tall) runs past the bottom edge: a card is cut at the fold, and a scrollbar thumb at the top right shows there is more below.
- **Components:** the 11 specimen wrappers lost their white card and 64 padding, so the parts sit straight on the light-grey section. Card, Image and Image Card stay white because they are cards. No node was bound to the deleted `light` token. Field and Pill carry their own ground, so `darken` was not needed.
- **Meet Sofia:** the beige photo background is now the **plaster** texture from the Textures page (labelled there "warm gray walls behind avatars"). The faint noise was tried first and read as plain grey even when turned up. Sofia herself is now an instance of the recolourable-shirt variant **290:2** from set 222:229 (burnt orange shirt, variable Avatar/Sofia shirt). The old photo rectangle 202:22 was moved to the Archive page, not deleted. She stays in the exact centre of the page.
- **Meet Sofia, after review:** the plaster still read as flat grey at the root's zoom. The texture is now 4x bigger (scale 0.25 → 1.0) with more contrast (0 → 0.8) and exposure −0.15, so it reads as grain beside the root and stays quieter than Sofia. She moved up 91 px so her hair sits one pad (80) below the top: she is a half figure, anchored to the bottom edge. Before and after at the root's zoom: [review-sofia-root-zoom-compare](shots/review-sofia-root-zoom-compare.png). At 1:1: [before](shots/review-before-meet-sofia.png) and [after](shots/final-meet-sofia.png).

## 6 · Arrangement

**Applied: A · Balanced.** It puts Sofia in the exact centre of the page.
- Column 1: The long road north, Components, Left / Right.
- Column 2: Cards, Meet Sofia, Isle of Skye.
- Column 3: Lists, Recent trips, Contact us.

Column heights are 3446 / 3467 / 3908; before they were 3752 (stretched) / 2992 / 3752 (stretched). Recent trips alone is 1826 tall, so a spread of about 350 is the smallest possible. The leftover space sits at the bottom of the columns (rule 10).

Alternatives, both shot before they were removed (the owner asked for the proposal frame to be deleted, and said arrangement is a subjective final step):
- [B · Hero over Sofia](shots/arrangement-B-hero-over-sofia.png)
- [C · Apps in the middle](shots/arrangement-C-apps-in-middle.png)
- A itself: [A · Balanced](shots/arrangement-A-balanced.png)

## Left open

- Inside Recent trips, the desktop list (1226 tall) is shorter than the mobile list (1665), so there is grey space under the desktop list. Fixing it means changing what the section shows, for example two desktop rows. It is left for the owner, because the section compares the two widths on purpose.
