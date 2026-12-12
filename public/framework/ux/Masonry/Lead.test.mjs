// Lead: a narrow lead panel beside its content. node public/framework/ux/Masonry/Lead.test.mjs
// Node has no DOM or layout, so this checks what Lead builds (the row, the panel, the main box, the flags); the
// stacking, the stickiness and the centring are checked on /framework/ux/Masonry/wide/ at 400, 1000, 1920 and 3440.
import Test from "../../core/Test/Test.js";

const t = new Test("Lead: a lead panel beside its content, sticky, start or centred");

// A tiny stand-in for the DOM, enough for View to build elements (the same one Slice.test.mjs uses).
class El {
	constructor(tag){ this.tagName = tag; this.children = []; this.dataset = {}; this.style = { props: {}, setProperty(k, v){ this.props[k] = v; } }; this.classList = new Set(); this.classList.contains = this.classList.has; }
	appendChild(c){ this.children.push(c); return c; }
	append(...c){ c.forEach(x => this.appendChild(x)); }
	addEventListener(){}
	setAttribute(){}
	getAttribute(){ return null; }
}
const { default: Lead } = await import("./Lead.js");
globalThis.document = { createElement: tag => new El(tag) };

const calls = [];
const lead = new Lead({ capture: false, lead: () => calls.push("lead"), main: () => calls.push("main") });
t.eq(calls, ["lead", "main"], "the lead is drawn first, then the main content");
t.eq(lead.el.children.length, 1, "one row inside the container box");
t.eq(lead.el.children[0].children.length, 2, "the row holds the panel and the main box");
t.ok(lead.panel && lead.content, "the panel and the main box are kept as properties");
t.eq(lead.el.dataset.align, undefined, "top-aligned by default");

const centred = new Lead({ capture: false, align: "center" });
t.eq(centred.el.dataset.align, "center", "align: center marks the box, so CSS centres the sticky panel");

const fixed = new Lead({ capture: false, sticky: false });
t.eq(fixed.el.dataset.static, "", "sticky: false marks the box static");

t.done();
