import { div, span, button, icon } from "/framework/core/View/View.js";
import "/framework/ui/icon/icon.js";
import L42View from "/framework/lew42/L42View.js";
import L42Button from "/framework/lew42/L42Button.js";

export const old = () => div.c("flex v gap", () => {
	div.c("flex gap v-center", () => { icon("star"); span("Starred"); });
	div.c("ui-icon-frame surface", () => icon("star"));
	div.c("ui-icon-rail", () => {
		button.c("ui-icon-btn", () => icon("favorite")).attr("type", "button").attr("aria-label", "like — flush");
		button.c("ui-icon-btn ui-icon-btn-bg", () => icon("favorite")).attr("type", "button").attr("aria-label", "like — background");
		const $b = button.c("ui-icon-btn ui-icon-btn-bg", () => icon("bookmark"))
			.attr("type", "button").attr("aria-label", "save — toggle").attr("aria-pressed", "false");
		$b.click(() => $b.attr("aria-pressed", $b.attr("aria-pressed") === "true" ? "false" : "true"));
		button.c("ui-icon-btn", () => icon("more_vert")).attr("type", "button").attr("aria-label", "more — disabled").attr("disabled", "");
	});
});

export const neu = () => div.c("flex v gap", () => {
	div.c("flex gap v-center", () => { L42View.icon("star"); span("Starred"); });
	L42View.icon("star");
	div.c("flex gap v-center", () => {
		new L42Button({ icon: "favorite" });
		new L42Button({ icon: "favorite", role: "primary" });
		new L42Button({ icon: "bookmark", role: "ghost" });
		new L42Button({ icon: "more_vert", disabled: true });
	});
});
