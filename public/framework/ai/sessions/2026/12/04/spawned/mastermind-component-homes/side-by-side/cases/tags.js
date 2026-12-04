import { div, span, input } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import L42Pill from "/framework/lew42/L42Pill.js";
import L42Field from "/framework/lew42/L42Field.js";
const names = ["core", "no-build", "esm", "a-really-long-tag-name-that-has-to-wrap-or-clip", "native", "static"];
export const old = () => div.c("surface pad flex wrap v-center gap", () => {
	names.forEach(name => span.c("ui-pill h4 flex v-center gap", () => { span(name); span.c("muted", "×").style("cursor", "pointer"); }));
	input().ac("ui-tags-input flex-1").attr("placeholder", "add a tag…");
});
export const neu = () => div.c("flex wrap v-center gap", () => {
	names.forEach(name => new L42Pill({ label: name, trail: "close" }));
	new L42Field({ placeholder: "add a tag…" });
});
