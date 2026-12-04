import { div, span, button, a, input, select, option, textarea, details, summary } from "/framework/core/View/View.js";
import "/framework/ext/tabs/tabs.js";
import L42Button from "/framework/lew42/L42Button.js";
import L42Buttons from "/framework/lew42/L42Buttons.js";
import L42Toggle from "/framework/lew42/L42Toggle.js";
import L42TabBar from "/framework/lew42/L42TabBar.js";

const long = "a really quite long control label that has to wrap or truncate somewhere";

// Old: the control grammar — one rectangle for button, link-as-button, input,
// select, textarea, details/summary, and a tab strip (ui/controls/page.js's
// row()). No toggle switch exists in the base grammar.
export const old = () => div.c("flex v gap", () => {
	div.c("flex wrap v-center gap", () => {
		button("Button");
		button.c("prim", "Prim");
		button.c("bg", "Bg");
		a.c("btn", "Link").href("#");
		input().attr("value", "Text field").attr("size", "12");
		select(() => { option("Select"); option("Another"); }).ac("auto");
		textarea("Textarea").attr("rows", "1").attr("cols", "12");
		details(() => summary("Summary"));
		button("Disabled").attr("disabled", "");
	});
	div.c("tabs underline", () => div.c("tab-bar", () => {
		a.c("tab active", "Tab").href("#");
		a.c("tab", "Tab").href("#");
		a.c("tab", long).href("#");
	}));
	// no base-theme toggle/switch exists
	div.c("flex v-center gap", () => { span("(no switch in the base grammar)"); });
});

export const neu = () => div.c("flex v gap", () => {
	div.c("flex wrap v-center gap", () => {
		new L42Button({ label: "Button" });
		new L42Button({ label: "Prim", role: "primary" });
		new L42Button({ label: "Ghost", role: "ghost" });
		new L42Button({ label: "Danger", role: "danger" });
		new L42Button({ label: "Link", link: "#" });
		new L42Button({ icon: "star" });
		new L42Button({ label: "Disabled", disabled: true });
		new L42Button({ label: long });
	});
	new L42Buttons({ buttons: ["Cancel", { label: "Save", role: "primary" }] });
	new L42Buttons({ buttons: ["Cancel", { label: "Save", role: "primary" }], split: true });
	new L42Buttons({ buttons: ["Narrow", { label: "Also narrow", role: "primary" }], fill: true });
	new L42TabBar({ tabs: [{ label: "Tab", active: true }, "Tab", { label: long }] });
	new L42TabBar({ tabs: ["Feed", "Chat", "Me"], bottom: true });
	div.c("flex v-center gap", () => {
		new L42Toggle({ label: "On", on: true });
		new L42Toggle({ label: "Off" });
		new L42Toggle({ label: "Disabled", disabled: true });
		new L42Toggle({});
	});
});
