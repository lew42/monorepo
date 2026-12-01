import L42View from "./L42View.js";
import { div } from "../core/View/View.js";

/* Stat: a big number and its label. { is: "stat", value: "1,284", label: "Members", sub: "+12% this week" } */
export default class L42Stat extends L42View {
	render(){
		L42View.text(this.o.label ?? "", "h4");
		div.c("l42-stat-value", String(this.o.value ?? ""));
		if (this.o.sub) L42View.text(this.o.sub, "small").ac("l42-muted");
		this.kids();
	}
}
L42View.register("stat", L42Stat);
