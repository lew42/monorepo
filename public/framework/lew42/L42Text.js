import L42View from "./L42View.js";

/* Text: { is: "text", text, as: "h1 | h2 | h3 | h4 | body | label | small | muted", md: true }. It fills its column; it never has a width.
 * `md: true` reads inline markdown in the text: **bold**, `code` and [a link](url), built as DOM nodes, never as HTML. */
export default class L42Text extends L42View {
	static tag_for(o){ return /^h[1-4]$/.test(o.as) ? o.as : "p"; }
	static INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
	render(){
		const as = this.o.as || "body";
		this.ac("l42-t", as === "muted" ? "l42-body l42-muted" : `l42-${as}`);
		const text = this.o.text ?? "";
		if (!this.o.md){ this.text(text); return; }   // never return the view: render's return value is appended
		let last = 0;
		for (const m of text.matchAll(L42Text.INLINE)){
			if (m.index > last) this.el.append(text.slice(last, m.index));
			const [, bold, code, label, href] = m;
			const node = document.createElement(bold ? "strong" : code ? "code" : "a");
			node.textContent = bold ?? code ?? label;
			if (href && /^(https?:|\/|#)/.test(href)) node.href = href;
			this.el.append(node);
			last = m.index + m[0].length;
		}
		if (last < text.length) this.el.append(text.slice(last));
	}
}
L42View.register("text", L42Text);
