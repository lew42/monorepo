import { div, label, input, select, option, span } from "/framework/core/View/View.js";
import L42Field from "/framework/lew42/L42Field.js";

const long = "a really quite long hint sentence that has to wrap somewhere inside the column";

// Old: ui/field/page.js's own templates — a label wrapping a control plus a note,
// no ui.field() call exists on purpose (see the page).
const field = (opts = {}) => label.c("flex v gap", () => {
	div.c("h4", opts.title ?? "Email");
	const $i = input().attr("type", opts.type ?? "email").attr("value", opts.value ?? "mike@lew42");
	if (opts.disabled) $i.el.disabled = true;
	span.c("muted", opts.hint ?? "We never send anything.");
}).style("--gap", "calc(var(--gap) * 0.4)");

const invalid = () => label.c("flex v gap", () => {
	div.c("h4", "Email");
	input().attr("type", "email").attr("value", "mike@lew42")
		.attr("aria-invalid", "true").style("borderColor", "var(--prime)");
	span("That address is missing a domain.").style("color", "var(--prime)");
}).style("--gap", "calc(var(--gap) * 0.4)");

const chooser = () => label.c("flex v gap", () => {
	div.c("h4", "Tier");
	select(() => { option("core"); option("ext"); option("util"); });
}).style("--gap", "calc(var(--gap) * 0.4)");

export const old = () => div.c("flex v gap", () => {
	field();
	invalid();
	chooser();
	field({ title: "Textarea", value: "" });
	field({ title: "Empty", value: "", hint: "" });
	field({ title: "Disabled", disabled: true, hint: long });
});

export const neu = () => div.c("flex v gap", () => {
	new L42Field({ label: "Email", type: "email", value: "mike@lew42", hint: "We never send anything." });
	// no error/invalid concept exists on L42Field — this is the closest it has, a forced hover look
	new L42Field({ label: "Email", type: "email", value: "mike@lew42", hint: "That address is missing a domain.", state: "hover" });
	new L42Field({ label: "Search", icon: "search", placeholder: "Filter modules…" });
	new L42Field({ label: "Password", type: "password", trail: "visibility" });
	new L42Field({ label: "Notes", rows: 3, placeholder: "Textarea" });
	new L42Field({ label: "Empty" });
	new L42Field({ label: "Disabled", value: "mike@lew42", disabled: true, hint: long });
	new L42Field({ label: "Outline", value: "mike@lew42", outline: true });
});
