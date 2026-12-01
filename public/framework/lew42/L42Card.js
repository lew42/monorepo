import L42View from "./L42View.js";
import L42Image from "./L42Image.js";
import L42Buttons from "./L42Buttons.js";
import { div } from "../core/View/View.js";

/* Card: card-fill with its own pad and gap, and it takes ANY children (the slot Lew42 lacked in Figma).
 * { is: "card", image: true | "url" | {src, ratio}, side: true, cover: true, kicker, title, size: "h1".."h4", text, buttons: [...], children,
 *   section: true (section-fill instead of card-fill — a preview panel nested straight on a board frame's own darken canvas, not a card on a section),
 *   darken: true (one step darker than its parent — a card nested inside a card, Figma's "nest by darkening" rule),
 *   prime: true (the prime accent fill, on-color text — a single branded CTA card),
 *   cap: true (a cover card no taller than the first screen less the page header, so its words and buttons are above the fold at any width) }
 * The image is full-bleed on top (or beside, with `side`); the buttons row sits last.
 * With `cover` the image fills the whole card (at the image's ratio) and the words sit on it, bottom left, in dark mode. */
export default class L42Card extends L42View {
	render(){
		const o = this.o;
		this.flag("side");
		this.flag("section");
		this.flag("darken");
		this.flag("prime");
		this.flag("cap");
		if (o.cover){
			this.flag("cover");
			if (!o.mode) this.attr("data-mode", "dark");
			const ratio = typeof o.image === "object" && o.image.ratio;
			if (ratio) this.style("--l42-ratio", String(ratio).replace(":", "/"));
		}
		if (o.image) new L42Image({ ...(typeof o.image === "object" ? o.image : typeof o.image === "string" ? { src: o.image } : {}), class: "l42-card-image" });
		const body = () => {
			if (o.kicker || o.title || o.text) div.c("l42-card-head", () => {
				if (o.kicker) L42View.text(o.kicker, "h4");
				if (o.title) L42View.text(o.title, o.size || "h3");
				if (o.text) L42View.text(o.text, "body");
			});
			this.kids();
			if (o.buttons?.length) new L42Buttons({ buttons: o.buttons });
		};
		o.side ? div.c("l42-card-body", body) : body();
	}
}
L42View.register("card", L42Card);
