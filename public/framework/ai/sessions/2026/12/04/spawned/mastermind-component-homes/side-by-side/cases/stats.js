import { div, icon } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import L42Stat from "/framework/lew42/L42Stat.js";
import L42Section from "/framework/lew42/L42Section.js";
const items = [["npm deps", "3"], ["build steps", "0"], ["core classes", "5"], ["a very long label that has to wrap in its tile", "1,284,000,000"], ["empty", ""]];
export const old = () => div.c("flex v gap", () => {
	div.c("grid gap auto", () => items.forEach(([label, value]) =>
		div.c("card flex v", () => { div.c("h4 muted", label); div.c("h2", value); }).style("--gap", "calc(var(--gap) * 0.1)"))).style("--column", "9em");
	div.c("grid gap auto", () => [["trending_up", "requests", "1.2M"], ["schedule", "p95", "84ms"]].forEach(([g, label, value]) => div.c("card flex v", () => {
		div.c("flex v-center gap", () => { icon(g).style({ color: "var(--prime)", fontSize: "1em" }); div.c("h4 muted", label); }).style("--gap", "calc(var(--gap) * 0.4)");
		div.c("h2", value);
	}).style("--gap", "calc(var(--gap) * 0.1)"))).style("--column", "10em");
});
export const neu = () => new L42Section({}, () => {
	div.c("flex wrap gap", () => {
		items.forEach(([label, value]) => new L42Stat({ label, value }));
		new L42Stat({ icon: "check_circle", label: "Fast", sub: "Small pages, few parts." });
		new L42Stat({ label: "requests", value: "1.2M", flip: true, sub: "+12% this week" });
	});
});
