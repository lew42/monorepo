import { div, h1, h2, h3, h4, p, ul, ol, li, a, small } from "/framework/core/View/View.js";
import L42Text from "/framework/lew42/L42Text.js";
const long = "a really quite long run of body text that has to wrap onto several lines once the viewport gets narrow, over and over, to prove it never overflows its box";
export const old = () => div.c("flow", () => {
	h1("Page title");
	h2("Section title");
	h3("Sub-section title");
	h4("Annotation heading");
	p("Body copy, with ", a("a link").href("/framework/"), " inside it.");
	ul(() => { li("First item"); li("Second item"); li("Third item"); });
	ol(() => { li("First step"); li("Second step"); li("Third step"); });
	p(long);
	p("");
	small("A small caption, the browser's own small element.");
});
export const neu = () => div.c("flow", () => {
	new L42Text({ as: "h1", text: "Page title" });
	new L42Text({ as: "h2", text: "Section title" });
	new L42Text({ as: "h3", text: "Sub-section title" });
	new L42Text({ as: "h4", text: "Annotation heading" });
	new L42Text({ as: "body", md: true, text: "Body copy, with **bold**, `code` and [a link](/framework/) inside it." });
	new L42Text({ as: "label", text: "A label line" });
	new L42Text({ as: "small", text: "A small caption." });
	new L42Text({ as: "muted", text: "A muted line, for de-emphasis." });
	new L42Text({ as: "body", text: long });
	new L42Text({ as: "body", text: "" });
});
