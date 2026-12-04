import { div, h4 } from "/framework/core/View/View.js";
import { background } from "/framework/ui/background/background.js";
import L42Section from "/framework/lew42/L42Section.js";

const box = (label, build) => div.c("flex v gap", () => {
	h4.c("muted", label);
	div.c("surface").style("width", "220px").style("height", "120px").style("position", "relative").append(build);
});

// Old: ui/background's ten decorative layer kinds, each a one-line drop-in behind
// whatever content a box already holds (dots, grid, stripes, texture, scatter,
// blobs, wave, spotlight, ground, gradient).
export const old = () => div.c("flex wrap gap", () => {
	["dots", "grid", "stripes", "scatter", "blobs", "wave", "spotlight", "gradient"].forEach(kind =>
		box(kind, () => { background(kind); div.c("background-content pad", () => h4(kind)); }));
});

// New: there is no decorative-pattern layer in lew42. The closest things are
// L42Section's `image` (a photo/texture as background-image, with `tile` to repeat
// it) and L42Image's `tint`/`shade` (recolor a mask over a photo) — both are for a
// REAL photo/mask asset, not a generated pattern, so there is nothing to render here
// without a real image file. Shown instead: the plain section fills `image`/`tile`
// would sit behind (section-fill, darken), which is the only "background" L42 draws
// with no asset.
export const neu = () => div.c("flex wrap gap", () => {
	new L42Section({}, () => h4("section (fill)")).style("width", "220px");
	new L42Section({ darken: true }, () => h4("section darken")).style("width", "220px");
});
