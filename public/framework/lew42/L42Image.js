import L42View from "./L42View.js";
import { el } from "../core/View/View.js";

/* Image: a placeholder until it has a src; photos are grayscale. { is: "image", src, ratio: "16/9", alt, icon, color, cutout }.
 * Height comes from the ratio, never a fixed height. `color` keeps the photo's colours; `cutout` is a figure with a transparent
 * background (a person) that stands on the bottom of its section at the section's full height. */
export default class L42Image extends L42View {
	render(){
		this.flag("color");
		if (this.o.cutout) this.attr("data-cutout", "").attr("data-color", "");
		if (this.o.ratio) this.style("--l42-ratio", String(this.o.ratio).replace(":", "/"));
		if (this.o.src) el("img").attr("src", this.o.src).attr("alt", this.o.alt ?? "").attr("loading", "lazy");
		else L42View.icon(this.o.icon || "image");
	}
}
L42View.register("image", L42Image);
