import { div, p, details, summary } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import L42Panel from "/framework/lew42/L42Panel.js";
import L42PanelSection from "/framework/lew42/L42PanelSection.js";
import L42Text from "/framework/lew42/L42Text.js";
const long = "a really quite long question that has to wrap onto a second line to show what happens?";
export const old = () => div.c("flex v", () => {
	[["What is it?", "A no-build web framework."], [long, "Because a long answer is a long answer, and it should wrap inside the same inset as the summary does."], ["Empty?", ""]].forEach(([q, a], i) =>
		details.c("ui-accordion-item", () => { summary(q); p.c("muted", a); }).attr("name", "faq").attr(...(i === 0 ? ["open", ""] : ["data-x", "1"])));
});
export const neu = () => new L42Panel({}, () => {
	[["What is it?", "A no-build web framework."], [long, "Because a long answer is a long answer, and it should wrap inside the same inset as the summary does."], ["Empty?", ""]].forEach(([q, a], i) =>
		new L42PanelSection({ title: q, closed: i !== 0 }, () => new L42Text({ label: a })));
});
