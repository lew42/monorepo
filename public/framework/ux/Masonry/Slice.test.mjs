// Slice: a preset row of unit columns. node public/framework/ux/Masonry/Slice.test.mjs
// Node has no DOM, so this checks what Slice decides (the total and each slot's units), not the browser's widths;
// the widths are checked on /framework/ux/Masonry/slices/ at 400, 1000, 1920 and 3440.
import Test from "../../core/Test/Test.js";

const t = new Test("Slice: a quad cut into units, narrow sides, nested pairs");

// A tiny stand-in for the DOM, enough for View to build elements.
class El {
	constructor(tag){ this.tagName = tag; this.children = []; this.dataset = {}; this.style = { props: {}, setProperty(k, v){ this.props[k] = v; } }; this.classList = new Set(); this.classList.contains = this.classList.has; }
	appendChild(c){ this.children.push(c); return c; }
	append(...c){ c.forEach(x => this.appendChild(x)); }
	addEventListener(){}
	setAttribute(){}
	getAttribute(){ return null; }
}
// Import first, so View.stylesheet() sees no document and skips the <link>; then give View a document to build with.
const { default: Slice } = await import("./Slice.js");
globalThis.document = { createElement: tag => new El(tag) };
const slots = s => s.el.children.map(c => c.style.props["--units"] ?? (c.dataset.narrow === "" ? "narrow" : "?"));
const seen = [];

const quad = new Slice({ units: [2, 1, 1], capture: false, fill: (slot, u, i) => seen.push([u, i]) });
t.eq(quad.el.style.props["--total"], "4", "a double and two singles add up to a quad");
t.eq(slots(quad), ["2", "1", "1"], "each slot carries its units");
t.eq(seen, [[2, 0], [1, 1], [1, 2]], "fill is called once per slot, in order, with its units and index");

const sbs = new Slice({ units: ["narrow", 2, "narrow"], capture: false });
t.eq(slots(sbs), ["narrow", "2", "narrow"], "a narrow side is marked, not given units");
t.eq(sbs.el.style.props["--total"], "4", "a narrow side counts as one unit toward the row's width");

const pair = new Slice({ units: [2, 2], nested: true, capture: false });
t.eq(pair.el.dataset.nested, "", "nested marks the row so its slots stretch to one height");

t.done();
