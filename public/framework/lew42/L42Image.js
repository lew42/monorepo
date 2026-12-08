import L42View from "./L42View.js";
import { el } from "../core/View/View.js";

/* Image: a placeholder until it has a src; photos are grayscale. { is: "image", src, ratio: "16/9", alt, icon, color, cutout, focus, open }.
 * Height comes from the ratio, never a fixed height. `focus` moves the crop (object-position) for a photo cropped tighter
 * than its subject — "top" keeps a face from being cut off; any CSS object-position value works too ("50% 20%").
 * `color` keeps the photo's colours; `cutout` is a figure with a transparent
 * background (a person) that stands on the bottom of its section at the section's full height. `cutout: "head"` hangs it from one pad of headroom instead,
 * cropped by the stage's bottom edge, and `crop: 2` scales it up (a bust from a full-body figure). `tint: {mask, color}`
 * (or a list) recolours one part of a cutout, Figma's Color-blend layer: a mask PNG the size of the image (its alpha is the
 * part), filled with the colour and blended with mix-blend-mode: color. `shade: 0.81` darkens the part first (Figma's
 * exposure −0.3 is about 2^−0.3 = 0.81), by a multiply layer under the colour. `fill` drops the ratio and
 * fills the height of its cell (a half of a fixed-height Left/Right), cropped to cover. `open: true` wraps the img in a
 * real link (<a target=_blank rel=noopener>) to its own `src`, so a click opens it full size; `open: "<url>"` opens that
 * url instead. Opt-in only — a caller with its own click handler (the /models/ rail thumbnails) leaves it off. Not
 * meant for `cutout` (its stage sits at z-index: -1 under its siblings) or an L42Card `cover` image (position:
 * absolute at z-index: -2 — the display:contents anchor doesn't click there, measured 2026-12-01); set `open`
 * on a plain or `fill` image. `contain` shows the whole photo (object-fit: contain) on no fill instead of cropping it: a
 * generated image, judged whole (L42Tile). */
export default class L42Image extends L42View {
	render(){
		this.flag("color");
		this.flag("contain");
		this.flag("fill");
		if (this.o.crop) this.style("--l42-crop", String(this.o.crop));
		if (this.o.cutout) this.attr("data-cutout", this.o.cutout === true ? "" : String(this.o.cutout)).attr("data-color", "");
		if (this.o.ratio) this.style("--l42-ratio", String(this.o.ratio).replace(":", "/"));
		if (this.o.focus) this.style("--l42-focus", { top: "50% 0%", bottom: "50% 100%", center: "50% 50%" }[this.o.focus] ?? this.o.focus);
		if (this.o.src){
			const img = el("img").attr("src", this.o.src).attr("alt", this.o.alt ?? "").attr("loading", "lazy");
			if (this.o.open) el.c("a", "l42-image-link", img).attr("href", this.o.open === true ? this.o.src : this.o.open).attr("target", "_blank").attr("rel", "noopener");
		} else L42View.icon(this.o.icon || "image");
		for (const t of [].concat(this.o.tint ?? [])){
			const mask = `url("${t.mask}")`, grey = Math.round(255 * (t.shade ?? 1));
			if (t.shade) el.c("span", "l42-recolor").attr("data-shade", "").style("--l42-mask", mask).style("background-color", `rgb(${grey} ${grey} ${grey})`);
			el.c("span", "l42-recolor").style("--l42-mask", mask).style("background-color", t.color);
		}
	}
}
L42View.register("image", L42Image);
