The class: `Masonry extends View`, about 100 lines. It draws a List's members (`view_of`), keeps N column divs (`.ux-masonry-col`), and appends each item to the shortest column in list order (the arithmetic is [Lanes.js](/framework/ux/Masonry/)).

- **`draw()`** runs on every List change: it makes views for new members, drops the views of members that left, then calls `layout()`.
- **`layout(all)`** places only the new items when the list grew at the end (streaming); otherwise (a remove, a reorder, a new column count, the font landing) it redistributes every item by moving the existing nodes. Each pass reads every height before it moves anything.
- **`count(width, gap)`** is the seam for the column count: by default `Lanes.count()` with columns near 500px, within 300–750px.
