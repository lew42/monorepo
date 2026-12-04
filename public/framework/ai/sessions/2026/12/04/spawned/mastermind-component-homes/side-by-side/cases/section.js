import { div, span, p } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import { section } from "/framework/ui/section/section.js";
import L42Section from "/framework/lew42/L42Section.js";
export const old = () => div.c("flex v gap", () => {
	section("bleed", () => div.c("flex wrap gap", () => { span.c("ui-pill h4", "Full width"); span.c("ui-pill h4", "no side margin"); }));
	section("grid auto gap", () => ["Alpha", "Beta", "Gamma", "Delta"].forEach(l => div.c("surface pad", () => p(l)))).style("--column", "10em");
	section("flow ui-section-br", () => { p("A plain paragraph, flowing with the next one."); p("Hover shows the class names."); });
});
export const neu = () => div.c("flex v gap", () => {
	new L42Section({ kicker: "Kicker", title: "A section", text: "The base behind cards: fill, pad, gap.", cols: 2 }, () => { new L42Section({ card: true, title: "One" }); new L42Section({ card: true, title: "Two" }); });
	new L42Section({ title: "Dark", mode: "dark", text: "A dark band." });
});
