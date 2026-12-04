import { div, p, button, icon } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import L42Panel from "/framework/lew42/L42Panel.js";
import L42PanelSection from "/framework/lew42/L42PanelSection.js";
import L42Button from "/framework/lew42/L42Button.js";
import L42Section from "/framework/lew42/L42Section.js";
export const old = () => div.c("flex v gap", () => {
	div.c("ui-panel surface", () => {
		div.c("ui-panel-head flex v-center split gap", () => { div.c("h3", "Delete branch?"); button(() => icon("close")).style({ background: "none", border: "none", padding: "0" }); });
		div.c("ui-panel-body", () => p("`compliance/dev` and its preview deployment go away. This cannot be undone. A longer sentence to see how the body wraps at a narrow width."));
		div.c("ui-panel-foot flex gap reverse", () => { button.c("prim", "Delete"); button("Cancel"); });
	}).style("max-width", "32em");
	div.c("ui-panel surface raised", () => {
		div.c("ui-panel-body", () => p("No header, so no hairline above."));
		div.c("ui-panel-foot flex gap reverse", () => button.c("prim", "Got it"));
	}).style("max-width", "32em");
});
export const neu = () => new L42Section({}, () => div.c("flex v gap", () => {
	new L42Panel({ title: "Properties", actions: ["add", "menu"] }, () => {
		new L42PanelSection({ title: "Layout" }, () => p("Auto layout, 16 gap."));
		new L42PanelSection({ title: "Fill", check: true }, () => p("Solid, accent."));
		new L42PanelSection({ title: "Closed section", closed: true }, () => p("hidden"));
	}).style("max-width", "32em");
	new L42Panel({}, () => p("No header."));
}));
