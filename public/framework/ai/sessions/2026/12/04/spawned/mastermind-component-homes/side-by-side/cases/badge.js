import { div, span, icon } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import L42Pill from "/framework/lew42/L42Pill.js";
const long = "a really quite long badge label that has to wrap or truncate somewhere";
export const old = () => div.c("flex wrap v-center gap", () => {
	span.c("ui-badge ui-pill h4", "default");
	span.c("ui-badge ui-pill h4 accent", "shipped");
	span.c("ui-badge ui-pill h4 outline", "outline");
	span.c("ui-badge ui-pill h4 dot accent", "live");
	span.c("ui-badge ui-pill h4 accent", "7");
	span.c("ui-badge ui-pill h4 flex v-center gap", () => { icon("check").style("fontSize", "1em"); span("verified"); });
	span.c("ui-badge ui-pill h4", long);
	span.c("ui-badge ui-pill h4", "");
});
export const neu = () => div.c("flex wrap v-center gap", () => {
	new L42Pill({ label: "default" });
	new L42Pill({ label: "shipped", role: "prime" });
	new L42Pill({ label: "outline", role: "outline" });
	new L42Pill({ label: "live", role: "prime" });
	new L42Pill({ label: "7", role: "prime" });
	new L42Pill({ label: "verified", icon: "check" });
	new L42Pill({ label: long });
	new L42Pill({ label: "" });
});
