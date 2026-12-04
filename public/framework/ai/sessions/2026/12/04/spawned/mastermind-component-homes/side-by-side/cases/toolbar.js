import { div, button, input, icon } from "/framework/core/View/View.js";
import L42Buttons from "/framework/lew42/L42Buttons.js";
import L42Field from "/framework/lew42/L42Field.js";

// Old: ui/toolbar/page.js's own templates — "There is no ui.toolbar()": a bar is
// `card flex wrap gap v-center` and the interesting part is what you put in it.
const toolbar = () => div.c("card flex wrap gap v-center", () => {
	div.c("flex v-center gap", () => {
		button.c("prim", "New");
		button("Import");
	}).style("--gap", "calc(var(--gap) * 0.3)");

	input().ac("flex-1").attr("type", "search").attr("placeholder", "Filter modules…")
		.style("minWidth", "9em");

	div.c("flex v-center gap", () => {
		button(() => icon("view_list"));
		button(() => icon("view_module"));
	}).style("--gap", "calc(var(--gap) * 0.3)");
});

const heading = () => div.c("card flex wrap gap v-center split", () => {
	div.c("flex v", () => { div.c("h4 muted", "Core"); div.c("h3", "View"); });
	div.c("flex v-center gap", () => {
		button("Discard");
		button.c("prim", "Publish");
	}).style("--gap", "calc(var(--gap) * 0.3)");
});

// The honest answer to a toolbar with no room: wrap vs horizontal scroll.
const ROW = ["New", "Import", "Export", "Share", "Archive"];
const row = () => ROW.forEach((label, i) => i === 0 ? button.c("prim", label) : button(label));
const wrapping = () => div.c("card flex wrap gap v-center", row).style("--gap", "calc(var(--gap) * 0.3)");

export const old = () => div.c("flex v gap", () => {
	toolbar();
	heading();
	wrapping();
	// edge case: empty search, no actions
	div.c("card flex wrap gap v-center", () => {
		input().ac("flex-1").attr("type", "search").attr("placeholder", "a really quite long placeholder that has to truncate or wrap somewhere");
	});
});

export const neu = () => div.c("flex v gap", () => {
	div.c("card flex wrap gap v-center", () => {
		new L42Buttons({ buttons: [{ label: "New", role: "primary" }, "Import"] });
		new L42Field({ icon: "search", placeholder: "Filter modules…" }).style("flex", "1").style("min-width", "9em");
		new L42Buttons({ buttons: [{ icon: "view_list" }, { icon: "view_module" }] });
	});

	div.c("card flex wrap gap v-center split", () => {
		div.c("flex v", () => { div.c("h4 muted", "Core"); div.c("h3", "View"); });
		new L42Buttons({ buttons: ["Discard", { label: "Publish", role: "primary" }] });
	});

	div.c("card flex wrap gap v-center", () => {
		new L42Buttons({ buttons: [{ label: "New", role: "primary" }, "Import", "Export", "Share", "Archive"] });
	});

	div.c("card flex wrap gap v-center", () => {
		new L42Field({ icon: "search", placeholder: "a really quite long placeholder that has to truncate or wrap somewhere" }).style("flex", "1");
	});
});
