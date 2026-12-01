import L42View from "./L42View.js";
import { el } from "../core/View/View.js";

/* Avatar: a circle with a photo or initials. { is: "avatar", src, name: "Ana Lima", size: 2 | 3 | 4 } (size is size/N). */
export default class L42Avatar extends L42View {
	render(){
		const o = this.o;
		if (o.size) this.style("--l42-av", `var(--l42-size-${String(o.size).replace(".", "-")})`);
		if (o.src) el("img").attr("src", o.src).attr("alt", o.name ?? "");
		else this.text(o.initials ?? (o.name ?? "?").split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase());
	}
}
L42View.register("avatar", L42Avatar);
