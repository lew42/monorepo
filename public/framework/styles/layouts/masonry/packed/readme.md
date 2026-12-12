# Packed — the masonry wall with its order kept

The same notes as [Masonry](../readme.md), drawn by [ux/Masonry](../../../../ux/Masonry/readme.md): plain columns, and each note is appended to the column that is shortest so far, in DOM order, so the first notes stay at the top.

Code: `styles/layouts/masonry/packed/page.js` (`Masonry.of()` over `site.notes(24)`, columns near 280px). Until 2026-12-12 this page used `pack()` and the `.packed` grid of 4px rows; both were removed when `ux/Masonry` replaced them.
