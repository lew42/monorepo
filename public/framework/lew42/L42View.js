import View, { el, icon } from "../core/View/View.js";

View.stylesheet(import.meta, "l42.css");

/* The base of every Lew42 v3 component. A component is made two ways, and both give the same DOM:
 *   new L42Card({ title: "Hi", buttons: ["Cancel", { label: "Save", role: "primary" }] }, () => { … any children … })
 *   L42View.build({ is: "card", title: "Hi", children: ["Some text.", { is: "button", label: "Go" }] })   // from JSON (page.jsonl)
 * Props live on `this.o`, never on the view itself: View already owns `text`, `href`, `toggle`, `show`… (core/View/View.js).
 * Every component takes `scale` (mobile | default | desktop | auto) and `mode` (light | dark), as Figma's modes do,
 * plus `class`, `basis` (its share of a row: `basis: 1200` or `"36em"`), and `padPx`/`gapPx` (a one-off --l42-pad/
 * --l42-gap override, px or any length, for a spec that doesn't land on a Scale step). */
export default class L42View extends View {

	assign(o = {}, fill){
		if (typeof o === "function") [o, fill] = [{}, o];
		this.o = o;
		this.fill = fill ?? (typeof o.fill === "function" ? o.fill : undefined);
		if (this.constructor.tag_for) this.tag = this.constructor.tag_for(o);
		return this;
	}

	// ⚠ One class per component, from its own name only (L42NavBar → l42-nav-bar). View's own classify walks the chain and
	// would add "l42" for this base class, which is the token root: every component would reset scale and mode to the defaults.
	classify(){
		this.ac("l42-" + this.constructor.name.slice(3).split(/(?=[A-Z])/).join("-").toLowerCase());
	}

	prerender(){
		super.prerender();
		const { scale, mode } = this.o;
		if (scale === "fit") L42View.fit(this.el);
		else if (scale) this.attr("data-scale", scale);
		if (mode) this.attr("data-mode", mode);
		if (this.o.class) this.ac(this.o.class);
		// basis: a fixed share of a row (px or any length), shrinking when the row is narrower. Never a fixed height.
		if (this.o.basis != null) this.style("flex", `0 1 ${typeof this.o.basis === "number" ? this.o.basis + "px" : this.o.basis}`).style("max-width", "100%");
		// padPx/gapPx: a one-off override of a box's own --l42-pad/--l42-gap (px or any length), for a nested demo
		// whose own spec doesn't land on a Scale step (Figma's "nest by darkening" cards halve their pad each
		// level in). Leaves `scale` and the plain `gap: "text" | "0"` flag alone — this is for the rest.
		if (this.o.padPx != null) this.style("--l42-pad", typeof this.o.padPx === "number" ? this.o.padPx + "px" : this.o.padPx);
		if (this.o.gapPx != null) this.style("--l42-gap", typeof this.o.gapPx === "number" ? this.o.gapPx + "px" : this.o.gapPx);
	}

	render(){ this.kids(); }

	// The slot: a fill function, then `children` (JSON nodes or strings).
	kids(){
		this.fill?.call(this, this);
		L42View.build(this.o.children);
	}

	// Sets a data attribute when the prop is truthy: this.flag("side") → data-side.
	flag(name, on = this.o[name]){ if (on) this.attr(`data-${name}`, on === true ? "" : String(on)); return this; }

	/* scale: "fit" — the box picks its Scale mode from its OWN width, as the Figma kit's rule says ("the mode goes on the column
	 * and follows its real width"): under 700px Mobile, under 1500px Default, else Desktop. One shared ResizeObserver.
	 * offsetWidth, not the observer's rect: inside a zoomed L42Screen it is the frame's own (unzoomed) width. */
	static fit(el){
		L42View.fitter ??= new ResizeObserver(entries => entries.forEach(({ target }) => {
			const w = target.offsetWidth, s = w < 700 ? "mobile" : w < 1500 ? "default" : "desktop";
			if (w && target.dataset.scale !== s) target.dataset.scale = s;
		}));
		if (!el.dataset.scale) el.dataset.scale = "default";
		L42View.fitter.observe(el);
	}

	// ── Building from JSON ──
	static types = {};
	static register(name, Class){ L42View.types[name] = Class; return Class; }

	static build(node){
		if (node == null || node === false) return;
		if (Array.isArray(node)) return node.forEach(n => L42View.build(n));
		if (typeof node === "string") return L42View.text(node);
		const Class = L42View.types[node.is];
		if (!Class) return L42View.text(`Unknown component "${node.is}". Known: ${Object.keys(L42View.types).join(", ")}.`, "small");
		return new Class(node);
	}

	// A string child: "# " h1, "## " h2, "### " h3, "#### " h4 (the kicker), anything else body text.
	static text(str, as){
		if (!as){
			const m = /^(#{1,4}) (.*)$/s.exec(str);
			if (m) [as, str] = ["h" + m[1].length, m[2]];
		}
		as = as || "body";
		const tag = /^h[1-4]$/.test(as) ? as : "p";
		return el.c(tag, `l42-t l42-${as}`, str);
	}

	static icon(name){ return icon(name).ac("l42-icon"); }

	// Button lists accept strings ("Cancel") or button props ({label, role}).
	static button_node(b){ return typeof b === "string" ? { is: "button", label: b } : { is: "button", ...b }; }
}
