import { div, a } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import { table } from "/framework/ui/table/table.js";
import L42Table from "/framework/lew42/L42Table.js";
import L42Section from "/framework/lew42/L42Section.js";
import L42Card from "/framework/lew42/L42Card.js";
const rows = [["View", "core", "641"], ["Page", "core", "363"], ["a module with a really long name that has to wrap", "ext", "1,204"], ["", "", ""]];
export const old = () => div.c("flex v gap", () => {
	table(["module", "tier", "lines"], rows);
	table.c("num", ["module", "lines"], [["View", "641"], ["Page", "363"]]);
	table(["key", "does"], [[() => a.c("page-link", "Ctrl K").href("#"), "opens the palette"]]);
	table(["module", "tier", "lines", "classes", "exports", "callers", "last touched"], [["View", "core", "641", "1", "38", "61", "2026-08-17"]]);
});
export const neu = () => new L42Section({}, () => div.c("flex v gap", () => {
	new L42Card({}, () => new L42Table({ columns: ["module", "tier", "lines"], rows }));
	new L42Card({}, () => new L42Table({ columns: ["module", { label: "lines", align: "end" }], rows: [["View", "641"], ["Page", "363"]] }));
	new L42Card({}, () => new L42Table({ columns: ["key", "does"], rows: [[{ is: "pill", label: "Ctrl K" }, "opens the palette"]] }));
	new L42Card({}, () => new L42Table({ columns: ["module", "tier", "lines", "classes", "exports", "callers", "last touched"], rows: [["View", "core", "641", "1", "38", "61", "2026-08-17"]] }));
}));
