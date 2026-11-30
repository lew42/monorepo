# Layout page review (Lew42 v3, Nov 29)

The review is in Figma, not here: the frame **Review · Nov 29** ([`128:275`](https://www.figma.com/design/JYGQX0WaBO4HcGMZTkL2rx/Lew42-v3?node-id=128-275)), at the bottom of the Layout page's `root` (`81:3`). Nothing that already existed on the page was edited or deleted.

## What is wrong

- **The cards can't be seen.** In Color Mode, `section-fill` is an alias of `Colors/light` (#F5F5F5). Nine masters fill their "cards" with `section-fill` and put them on a `light` section, so a card is the same colour as the section around it. `card-fill` (white) is used by no master.
- **Padding without a surface, and double padding.** `Layout 1 · padded` pads 64 on a frame with no fill. `Layout 1 · page` pads 48, then 64 again inside, and both frames are the same gray. Each "· cards" master pads its section 32, using the **gap** token, then pads every card 64.
- **The Scale mode is set on the wrong frame.** The 1000 mode sits on the wrapper, so 412 px columns get the 1000 pad (the owner found this).
- **"Slot" frames are not slots.** They are plain gray frames that carry that name.

## Verdicts

Keep 3, fix 5, retire 9 (the permutation grid counts as one).

## The minimal set (section 2, `129:275`)

| Pattern | Node | Kind |
|---|---|---|
| Stack | `129:284` | wrapper: no fill, pad 0, gap only |
| Columns | `129:311` | wrapper that wraps (Columns of Cards = a card grid) |
| Section | `129:338` | the one padded gray band |
| Card | `129:376` | white card at pad 0; its Body pads; images flush |
| Flush split | `129:412` | the row has pad 0 and gap 0; the flush column carries no padding, the column beside it pads its own content (media card, sidebar + main) |
| Flush band | `129:467` | a full-width photo band; the text is padded once, over one scrim |

Below the six patterns sit three guide cards:

- **Which structure when:** 3-column masonry, flush split, flush band or a full-bleed image.
- **Use with care:** gray tiles on a white card, and when that works.
- **Scale modes and spacing tokens:** where each mode is set, and which token pads and which gaps.

The owner's edit on Index 2 (`I82:1916;81:2161`, columns at pad 0) was left as he made it.

## Second pass: layouts by resolution (the owner's direction, Nov 29)

The frame **Layout by resolution · Nov 29** ([`140:298`](https://www.figma.com/design/JYGQX0WaBO4HcGMZTkL2rx/Lew42-v3?node-id=140-298)) sits below the review in the same `root`. Each example is drawn at its real width, and each column takes the Scale mode of its own width. Every example has one short label, worded as what tends to work rather than as a rule.

- **Header:** names the masters that could survive, and refines what double padding means.
  - Survivors: Columns, the media card, text over image, and two 1920 three-column layouts.
- **500** (`140:311`):
  - 1 column: white cards on gray, a flush image in a card, text over an image, a dark section, and loose children vs one wrapper (three cards side by side).
  - 2 columns: stat tiles, a flush photo grid.
  - 3 columns: a button bar.
- **1000** (`142:325`):
  - 1 column: an article in one wide card, text over an image, gray tiles inside a white card (use with care).
  - 2 columns: two white cards on gray, a flush image beside a padded body, a sidebar beside main (flush), a dark half beside a light half.
- **1920** (`145:340`):
  - 1 column: a hero with text over an image, a wrapping card grid.
  - 2 columns: main and aside, a flush split screen.
  - 3 columns: sidebar | main | sidebar (masonry), panels | main | panels (flush), three equal cards.
