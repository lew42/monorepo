import { div, h4, p } from "/framework/core/View/View.js";
import "/framework/ui/words/words.js";
import "/framework/ui/scale/scale.js";
import L42Text from "/framework/lew42/L42Text.js";

const long = "a really quite long line of body text that has to wrap somewhere when the box is narrow";

// Old: one card, re-skinned by a word class (ui-compact shrinks pad/gap/type-density,
// ui-contrast bumps ink/line/wash). Same card, default vs both words on, so the word's
// whole effect is the diff between the two boxes.
const card = () => div.c("surface pad flex v gap", () => {
	h4.c("muted", "Framework");
	div.c("h3", "Modules");
	p(long);
});
export const old = () => div.c("flex v gap", () => {
	div.c("flex v gap", () => { h4.c("muted", "default"); card(); });
	div.c("flex v gap ui-compact", () => { h4.c("muted", "ui-compact"); card(); });
	div.c("flex v gap ui-contrast", () => { h4.c("muted", "ui-contrast"); card(); });
	// ui-scale: a fixed-width mockup (856px) shrunk to fit a narrow box, proportionally (em-based).
	div.c("flex v gap", () => {
		h4.c("muted", "ui-scale (856px design, in a ~300px box)");
		div.c("ui-scale", () => div.c("ui-scale-body").style("width", "300px").style("--scale-width", "53.5").append(() => card()));
	});
});

// New: no word classes exist. --l42-s (body text size) is not a class a caller
// opts into — every l42-section/.l42-cols column is a size container, and the
// SCREEN width (not the container) drives the ramp; this harness renders at two
// screen widths (500/1920) so the same markup should show two different sizes.
// There is no new-side equivalent of ui-compact's density knob or ui-contrast's
// ink bump, and no new-side equivalent of ui-scale's "shrink a fixed design".
export const neu = () => div.c("l42-section", () => {
	new L42Text({ as: "h4", text: "Framework" });
	new L42Text({ as: "h3", text: "Modules" });
	new L42Text({ as: "body", text: long });
});
