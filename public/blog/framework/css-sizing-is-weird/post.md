CSS sizing mostly does what you'd guess. Then, every so often, it does something so far from what you'd guess that you lose an afternoon to it. Here are three that got me, in plain CSS, with what the specs actually say and what I measured in Chrome.

## 1. Percentage padding isn't a percentage of you

I wanted a card whose padding grew with the card. So I wrote this:

```css
.card {
	padding: 4%;
}
```

My mental model was "4% of the card's width." That's wrong. A percentage padding is a percentage of the **containing block's** width. For an ordinary block in normal flow, that's the parent's content box. The card's own size never enters into it.

And it's the width for **all four sides**. `padding-top: 4%` is 4% of the containing block's *width*, not its height. The spec says "inline size", which is the width in a normal horizontal writing mode and the height in a vertical one.

```css
.parent { width: 500px; }
.parent > .child { padding: 4%; }   /* 20px on every side, top and bottom too */
```

That's also why the old aspect-ratio trick worked: `height: 0; padding-top: 56.25%` makes a 16:9 box, because the top padding reads the width. Nice trick. Confusing default.

One more wrinkle: "containing block" isn't always the parent. An absolutely positioned box resolves its percentages against the padding box of its nearest positioned ancestor, which can be far up the tree.

## 2. Grid fixes it, flexbox doesn't

This is where it got me. I had a row of cards of different widths, all with `padding: 4%`, and they all had the same padding. The narrow cards looked cramped and the wide ones looked fine.

The reason is the containing block again, and it's different in grid and flex:

- **A grid item's containing block is its grid area**, the cell it sits in. So `padding: 4%` on a grid item is 4% of its own column. A narrow cell gets narrow padding, a wide cell gets wide padding. That's what I wanted all along.
- **A flex item's containing block is the flex container.** Its percentages resolve against the container's width, so every card in a flex row gets the same padding, worked out from the whole row. In a wrapping row it doesn't matter how wide a card ends up; they all get 4% of the row.

```css
/* each card's padding follows its own column */
.grid { display: grid; grid-template-columns: 1fr 3fr; }
.grid > .card { padding: 4%; }

/* every card gets 4% of the whole row */
.row { display: flex; flex-wrap: wrap; }
.row > .card { padding: 4%; }
```

I measured both in a 1000px container:

<figure class="blog-exhibit">

| In a 1000px container | Card width | `padding: 4%` |
|---|---|---|
| grid, `1fr 3fr` | 250px | 10px |
| grid, `1fr 3fr` | 750px | 30px |
| flex, `0 0 250px` | 250px | 40px |
| flex, `0 0 750px` | 750px | 40px |

<figcaption>Measured in headless Chromium. Same 4%, same container. Grid follows the cell; flex follows the row.</figcaption>
</figure>

If you're stuck with flexbox, there are three ways out:

1. **A wrapper.** Make the flex item a plain wrapper and put the card inside it. The card is now a block inside the wrapper, so its containing block is the wrapper, which is exactly the card's width. One extra div, and `padding: 4%` means what you expected.
2. **Pad the children instead.** Same idea, no new element: leave the card unpadded and put the percentage padding on its children. Their containing block is the card.
3. **Container query units.** Make the card a container and size the padding in `cqi`, where `1cqi` is 1% of a query container's inline size.

The catch with option 3 is the one that bit me: **`cqi` measures the nearest *ancestor* container, never the element itself.** This does nothing useful:

```css
/* cqi here reads the card's PARENT container, not the card */
.card {
	container-type: inline-size;
	padding: 4cqi;
}
```

The card's own `4cqi` looks past the card to whatever container is above it. If there is none, it falls back to the small viewport size, so you've quietly written `4svw`. To make it work, the container has to be one level up from whatever you're padding:

```css
.card { container-type: inline-size; }
.card > * { padding-inline: 4cqi; }   /* 4% of the card's content box */
```

In this framework, the general padding token is

```css
--pad: calc(clamp(1rem, 4cqi, 4rem) * var(--size));
```

so it scales with whatever container it sits in, never below 1rem or above 4rem, times a size dial. Cards use their own token, `--pad-card: calc(clamp(1rem, 2.6%, 2em) * var(--size))`, and that one is a deliberate percentage. In a grid, 2.6% is a share of the card's own cell, which is exactly the behaviour I wanted from the start.

## 3. `container-type: inline-size` can collapse your box to zero

This one cost me the most hours, because nothing tells you it happened.

To make an element a size container, the browser has to know its width without looking at its content. Otherwise a container query could change the content, which changes the width, which changes the query, in a loop. So `container-type: inline-size` applies **inline-size containment**: the element's intrinsic width is worked out *as if it had no content*. Its intrinsic height still comes from the content as normal.

That's harmless when the width comes from outside: a normal block fills its parent, so who cares what its content wants. It's a disaster anywhere the width comes from the content, because the content now counts as nothing. The box shrinks to its own padding and border, and usually that's zero.

The places where width comes from content, and so the places this bites:

- a **flex item with `flex-basis: auto`** and no room to grow (more on this below);
- a **grid item in an `auto` track beside an `fr` track**, or in a `min-content`, `max-content` or `fit-content()` track;
- a **grid or flex item that isn't stretched**: `justify-self: start` in grid, `align-items: flex-start` in a column flexbox;
- an **inline-block**;
- an **absolutely positioned** box without both `left` and `right` set;
- a **float**;
- anything inside a **shrink-to-fit parent**, like an inline-block or a float. The parent asks its children how wide they want to be, the contained child answers "zero", and the parent shrinks to match.

A lone `auto` grid track does *not* collapse, which surprised me. When there's free space and no `fr` track, the grid stretches `auto` tracks to fill it. Put a `1fr` track beside it and the `fr` takes all the free space first, leaving the `auto` track at zero.

### Read the `flex` shorthand properly

Flexbox is where most people hit this, and the shorthand is the whole story. `flex` is three values: grow, shrink, basis.

```css
.item { flex: initial; }  /* 0 1 auto  ← the default */
.item { flex: 1; }        /* 1 1 0%    */
.item { flex: auto; }     /* 1 1 auto  */
.item { flex: none; }     /* 0 0 auto  */
```

(The spec writes `flex: 1` as `1 1 0`; browsers report `1 1 0%`. In a row with a known width they behave the same.)

A basis of `auto` with no width means "use my content's size". Under inline-size containment, that's zero. So:

- **The default, `0 1 auto`, collapses.** The basis is zero, and with a grow of 0 nothing ever makes it bigger. Same for `flex: none`.
- **`flex: auto` doesn't collapse, but it comes up short.** It starts from zero and grows into its share of the free space, while a sibling with content starts from its content size and gets the same share on top. In a row with no free space left, it's zero again.
- **`flex: 1` doesn't collapse.** Every item has a basis of 0, so they all start equal and split the row evenly. This is why "just add `flex: 1`" seems to fix it.

But `flex: 1` has its own trap: **a wrapping row of contained items never wraps.** Flexbox decides line breaks from each item's starting size, kept above its minimum. Normally the minimum is the item's min-content width, which forces a wrap when things get tight. With containment the min-content width is zero, so every item fits on line one, forever. I measured twelve contained `flex: 1` cards in a 1000px row: all twelve on one line, 83px each.

### Why it's so hard to debug

There's no error and no warning. Every declaration in devtools is valid and nothing is crossed out. The box just measures 0 wide, and devtools won't tell you why.

What you see depends on the content. Text gets laid out in zero width, so it breaks at every word and spills out of the box as a tall column, one word per line. Put `overflow: hidden` on the card, as you might, and the content is simply gone. Images with `max-width: 100%` are 0 wide either way. And the thing that looks broken is usually somewhere else: the parent shrank, or a sibling took the whole row. The cause is a property you added to make something *work*, often in a different file.

### The fixes

Give the width an outside source, or move the container:

```css
/* 1. an explicit width or basis */
.row > .card { container-type: inline-size; flex: 1 1 20rem; }

/* 2. a grid track with a floor */
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr)); }

/* 3. move the container up to a box that is sized from outside */
.row { container-type: inline-size; }   /* a normal block: fills its parent */
@container (width < 40rem) {
	.row > .card { flex-basis: 100%; }
}
```

Fix 1 also brings wrapping back: the 20rem basis is what flexbox checks when it decides the line breaks.

Fix 3 is the honest one. A box whose width comes from its content *can't* be a size container: that's exactly the loop containment exists to break. Moving `container-type` to an inner element doesn't help either, because the card asks that element how wide it wants to be, hears "zero", and collapses anyway. So put the container on something that gets its width from outside, like the row or the page column, and query that.

## Rules of thumb

- **A percentage padding reads the containing block's width, on all four sides.** Ask "whose width?" before writing one.
- **For padding that scales per card, use grid.** A grid item's percentages follow its own cell; a flex item's follow the whole row.
- **`cqi` never measures the element it's written on.** Put `container-type` on the parent of whatever you size in `cqi`.
- **Only put `container-type: inline-size` on a box whose width comes from outside**: a normal block, a stretched grid or flex item, or an explicit width or basis.
- **In a flex row of containers, give a real basis** (`flex: 1 1 20rem`). `flex: 1` hides the collapse and breaks wrapping.
- **A box is 0 wide and nothing looks wrong?** Search your CSS for `container-type` first.
