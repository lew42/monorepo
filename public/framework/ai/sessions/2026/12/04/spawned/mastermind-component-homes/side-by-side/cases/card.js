import { div, h3, p, a, span, button } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import L42Card from "/framework/lew42/L42Card.js";
import L42Section from "/framework/lew42/L42Section.js";
const long = "A DOM element with a chainable API, and one idea: capturing. This sentence is deliberately long so the card has to wrap its words at 500px and still look right at 1920px wide, with no truncation.";
export const old = () => div.c("flex wrap gap", () => {
	div.c("card", () => { div.c("h4 muted", "Core"); h3("View"); p(long); });
	div.c("card flex v", () => {
		div.c("wash").style({ aspectRatio: "16 / 9", margin: "calc(var(--pad-card) * -1) calc(var(--pad-card) * -1) 0" });
		div.c("h4 muted", "Team"); h3("Pro plan"); p("Unlimited members, priority support.");
		div.c("flex v-center gap", () => { button.c("prim", "Upgrade"); button("Compare"); });
	}).style("overflow", "hidden");
	div.c("card", () => { div.c("h4 muted", "Empty"); });
	div.c("card", () => {
		div.c("h4 muted", "Recent activity");
		["Pushed to main", "Opened a pull request", "Merged #482"].forEach(l => div.c("flex v-center split gap", () => { span(l); span.c("muted h4", "2h"); }));
	});
}).style("align-items", "start");
export const neu = () => new L42Section({}, () => div.c("flex wrap gap", () => {
	new L42Card({ kicker: "Core", title: "View", text: long });
	new L42Card({ image: true, kicker: "Team", title: "Pro plan", text: "Unlimited members, priority support.", buttons: [{ label: "Upgrade", role: "primary" }, "Compare"] });
	new L42Card({ kicker: "Empty" });
	new L42Card({ kicker: "Recent activity", children: ["Pushed to main", "Opened a pull request", "Merged #482"] });
}).style("align-items", "start"));
