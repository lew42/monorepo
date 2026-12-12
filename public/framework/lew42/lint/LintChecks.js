/* LintChecks.js — class LintChecks: the browser-side layout-law checker.
 *
 * No imports: this file is injected straight into a page (page.addScriptTag or page.evaluate)
 * and runs with plain DOM APIs only. `new LintChecks(opts).run(root)` walks every element under
 * `root` (default document.body) and returns one array of findings:
 *   [{check, law, level: "P0"|"P1", selector, rect:{x,y,w,h}, msg, value}]
 *
 * The law is docs/ui-kit/LAYOUT-LAW.md in the design repo; each check below is tagged with its
 * law number so a finding reads "Law 2: text 2px from the card's left edge".
 */
class LintChecks {
	// A Figma-twin frame (a board, or a screen frame standing in for a page) shows a specimen at the design's own fixed size, truncation and fill, so the P1 shape checks (ellipsis, fixed height, same-on-same) skip what is inside it.
	static FRAME = ".l42-board, .l42-board-body, .l42-board-frame, .l42-screen-frame";

	constructor(opts = {}){
		this.opts = opts;
		this.out = [];
	}

	run(root = document.body){
		this.prepare(root);
		this.text_edge_and_bg_no_pad();
		this.pad_no_bg();
		this.double_pad();
		this.overflow();
		this.clip();
		this.word_break();
		this.fixed_width_text();
		this.line_length();
		this.contrast();
		this.same_on_same();
		this.raw_color();
		this.raw_space();
		this.fixed_height();
		this.data_scale();
		this.darken_depth();
		this.voids();
		return this.dedupe();
	}

	/* Shared setup for run() and the standalone run_fold()/run_pinned() entry points below: the
	 * filtered element list every check walks. The dev bar (`.dev-bar`) is tooling bolted onto
	 * every page in local dev, deliberately outside `.l42`/the site's own theme (see
	 * framework/dev/DevBar/DevBar.js) — never a design-system component, so it never belongs in a
	 * layout-law report. */
	prepare(root = document.body){
		this.out = [];
		this.root = root;
		this.els = [...root.querySelectorAll("*")].filter(el => this.visible(el) && !el.closest(".dev-bar"));
	}

	/* fold: called alone, at the real (un-grown) viewport L42Lint.mjs loads the page at — 1920x880
	 * and 3440x1240, the same two sizes `design/tools/viewshots.mjs` already shoots. Checks the
	 * same three things a reader glancing at the page would: does the first heading fit above the
	 * fold, does the biggest (hero) image, and is the screen itself mostly ink rather than blank
	 * space. `root` scopes the search to a sub-tree, so a test can check one candidate at a time. */
	run_fold(root = document.body){
		this.prepare(root);
		this.fold();
		return this.out;
	}

	/* pinned: called alone, at the same un-grown viewport, before the page is scrolled for real. */
	run_pinned(root = document.body){
		this.prepare(root);
		this.pinned();
		return this.out;
	}

	/* The same box can earn the same message twice (an overflowing parent sitting inside another
	 * overflowing parent); keep one line per check+selector+message. */
	dedupe(){
		const seen = new Set(), out = [];
		for (const f of this.out){
			const key = `${f.check}|${f.selector}|${f.msg}|${f.rect.x},${f.rect.y},${f.rect.w},${f.rect.h}`;
			if (seen.has(key)) continue;
			seen.add(key);
			out.push(f);
		}
		return out;
	}

	/* ---- shared helpers ---- */

	visible(el){
		const r = el.getBoundingClientRect();
		if (!r.width || !r.height) return false;
		const cs = getComputedStyle(el);
		// checkVisibility also catches content Chrome lays out but never paints: a closed <details> keeps its boxes
		return cs.display !== "none" && cs.visibility !== "hidden" && (el.checkVisibility?.() ?? true);
	}

	add(check, law, level, el, msg, value){
		const r = el.getBoundingClientRect();
		this.out.push({ check, law, level, selector: this.selector(el), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, msg, value });
	}

	selector(el){
		if (el.id) return `#${el.id}`;
		const cls = (el.className || "").toString().trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".");
		return cls ? `${el.tagName.toLowerCase()}.${cls}` : el.tagName.toLowerCase();
	}

	// scheme: "light" | "dark" — which light-dark() branch to read. An unregistered custom property never
	// resolves light-dark() itself (var() substitutes, the function doesn't), so a raw getComputedStyle read
	// of a kit colour token is still literally "light-dark(a, b)" text; this picks the branch by hand.
	parse_color(str, scheme = "light"){
		if (!str) return null;
		str = str.trim();
		const light_dark = str.match(/^light-dark\(\s*([^,]+?)\s*,\s*([\s\S]+?)\s*\)$/);
		if (light_dark) return this.parse_color(scheme === "dark" ? light_dark[2] : light_dark[1], scheme);
		const rgb = str.match(/rgba?\(([^)]+)\)/);
		if (rgb){
			const parts = rgb[1].split(/[,\s/]+/).filter(Boolean).map(s => parseFloat(s));
			return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
		}
		const hex = str.match(/^#([0-9a-f]{3,8})$/i);
		if (hex){
			let h = hex[1];
			if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join("");
			const n = parseInt(h.slice(0, 6), 16);
			const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
			return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a };
		}
		return null;
	}

	/* Every CSSStyleRule in the document, recursing into @media/@layer/@supports grouping rules
	 * (a plain top-level walk misses anything inside a CSS @layer, which l42.css uses throughout). */
	all_style_rules(){
		if (this._rules) return this._rules;
		const out = [];
		const walk = rules => {
			for (const rule of rules ?? []){
				if (rule.style) out.push(rule);               // a style rule can ALSO nest rules (CSS Nesting), so this is not exclusive with the next line
				if (rule.cssRules && rule.cssRules.length) walk(rule.cssRules);
			}
		};
		for (const sheet of document.styleSheets){
			try { walk(sheet.cssRules); } catch {}
		}
		return this._rules = out;
	}

	is_painted(el){
		const cs = getComputedStyle(el);
		const bg = this.parse_color(cs.backgroundColor);
		if (bg && bg.a > 0.01) return true;
		if (cs.backgroundImage && cs.backgroundImage !== "none") return true;
		const sides = ["Top", "Right", "Bottom", "Left"];
		for (const s of sides){
			const w = parseFloat(cs[`border${s}Width`]);
			const style = cs[`border${s}Style`];
			const c = this.parse_color(cs[`border${s}Color`]);
			if (w > 0 && style !== "none" && c && c.a > 0.01) return true;
		}
		return false;
	}

	/* The first opaque colour behind `el`, compositing alpha up the ancestor chain. Default white. */
	effective_bg(el){
		let node = el, acc = { r: 255, g: 255, b: 255, a: 1 }, found_opaque = false;
		const chain = [];
		while (node){
			const cs = getComputedStyle(node);
			const bg = this.parse_color(cs.backgroundColor);
			if (bg && bg.a > 0.01) chain.push(bg);
			if (bg && bg.a >= 0.999){ found_opaque = true; break; }
			node = node.parentElement;
		}
		if (!found_opaque) chain.push({ r: 255, g: 255, b: 255, a: 1 });
		let result = chain.pop();
		while (chain.length){
			const top = chain.pop();
			result = {
				r: top.r * top.a + result.r * (1 - top.a),
				g: top.g * top.a + result.g * (1 - top.a),
				b: top.b * top.a + result.b * (1 - top.a),
				a: 1,
			};
		}
		return result;
	}

	rel_luminance(c){
		const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
		return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
	}

	contrast_ratio(c1, c2){
		const l1 = this.rel_luminance(c1), l2 = this.rel_luminance(c2);
		const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
		return (hi + 0.05) / (lo + 0.05);
	}

	/* direct, non-whitespace text nodes on an element, each as {node, rect} via a Range */
	direct_text_rects(el){
		const out = [];
		for (const n of el.childNodes){
			if (n.nodeType !== 3 || !n.textContent.trim()) continue;
			const range = document.createRange();
			range.selectNodeContents(n);
			const rects = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
			for (const r of rects) out.push(r);
		}
		return out;
	}

	is_control(el){
		if (["BUTTON", "INPUT", "TEXTAREA", "SELECT", "A"].includes(el.tagName)) return true;
		const cls = (el.className || "").toString();
		if (/\b(l42-button|l42-pill|l42-tab|l42-ctl|l42-field|btn|button)\b/.test(cls)) return true;
		return !!el.querySelector(":scope > input, :scope > textarea, :scope > select");   // a field wrapper holding its own control
	}

	/* An inline code or keyboard chip (`code`, `kbd`) is a pill: it gets the control floor, not the card one. */
	is_chip(el){
		return ["CODE", "KBD"].includes(el.tagName);
	}

	/* A painted box only has a visible edge when its paint differs from what is behind it: a flush section with
	 * the same fill as the section it sits in (and no border or image) shows no edge for text to touch. */
	paints_edge(el){
		if (!this.is_painted(el)) return false;
		const cs = getComputedStyle(el);
		if (cs.backgroundImage !== "none") return true;
		if (["Top", "Right", "Bottom", "Left"].some(s => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== "none" && (this.parse_color(cs[`border${s}Color`])?.a ?? 0) > 0.01)) return true;
		if (!el.parentElement) return true;
		const own = this.effective_bg(el), behind = this.effective_bg(el.parentElement);
		return Math.abs(own.r - behind.r) >= 3 || Math.abs(own.g - behind.g) >= 3 || Math.abs(own.b - behind.b) >= 3;
	}

	/* The law's exemption for "text inside an image overlay that has its own pad": a painted
	 * ancestor that is itself a photo/background-image (a card cover, not a flat colour) counts
	 * the same as a control once it has real padding. */
	is_image_overlay(el){
		return getComputedStyle(el).backgroundImage !== "none";
	}

	/* "Centred text never rides an edge" — an avatar's initials or a badge's number sit in the
	 * middle of a round/small box on purpose; only text closer to one edge than another is a
	 * real violation. */
	is_centered(rect, ancestorRect){
		const dx = Math.abs((rect.left + rect.right) / 2 - (ancestorRect.left + ancestorRect.right) / 2);
		const dy = Math.abs((rect.top + rect.bottom) / 2 - (ancestorRect.top + ancestorRect.bottom) / 2);
		return dx <= 2 && dy <= 2;
	}

	l42_scale_px(el){
		let node = el;
		while (node){
			const v = getComputedStyle(node).getPropertyValue("--l42-s").trim();
			if (v) return parseFloat(v) || null;
			node = node.parentElement;
		}
		return null;
	}

	/* The product of every ancestor's own CSS `zoom` (a board preview, L42Board.js, shows a
	 * component shrunk this way) — 1 where nothing in the chain sets it. `getComputedStyle` only
	 * ever reports a node's OWN declared zoom, never an inherited one, so every ancestor must be
	 * walked and multiplied by hand to get the cumulative on-screen scale. */
	effective_zoom(el){
		let node = el, z = 1;
		while (node){
			const v = parseFloat(getComputedStyle(node).zoom);
			if (v && !Number.isNaN(v)) z *= v;
			node = node.parentElement;
		}
		return z || 1;
	}

	// The vertical sides ("top", "bottom") past which a scroller from `el` up to `stop` hides more content.
	scrolled_out(el, stop){
		const cut = new Set();
		for (let n = el; n; n = n.parentElement){
			if (/auto|scroll/.test(getComputedStyle(n).overflowY)){
				if (n.scrollTop > 0) cut.add("top");
				if (n.scrollTop + n.clientHeight < n.scrollHeight - 1) cut.add("bottom");
			}
			if (n === stop) break;
		}
		return cut;
	}

	/* ---- checks ---- */

	text_edge_and_bg_no_pad(){
		for (const el of this.els){
			const rects = this.direct_text_rects(el);
			if (!rects.length) continue;
			let ancestor = el;
			while (ancestor && !this.paints_edge(ancestor)) ancestor = ancestor.parentElement;
			if (!ancestor) continue;
			const cs = getComputedStyle(ancestor);
			const minPad = Math.min(...["Top", "Right", "Bottom", "Left"].map(s => parseFloat(cs[`padding${s}`])));
			// A control, chip or image overlay needs 4px of clear space (the law's control floor), not half a scale step.
			const small = this.is_control(ancestor) || this.is_chip(ancestor) || this.is_image_overlay(ancestor);
			if (small && minPad >= 4) continue;
			const s = this.l42_scale_px(ancestor);
			const threshold = small ? 4 : s ? s * 0.5 : 8;
			const pr = ancestor.getBoundingClientRect();
			// An inline box's top and bottom are its font's own content area (padding there moves no line), so only
			// its sides can crowd text. A side that a horizontal scroller has scrolled out of view is not an edge.
			const sides = cs.display === "inline" ? ["left", "right"] : ["left", "right", "top", "bottom"];
			const scrolls = (cs.overflowX === "auto" || cs.overflowX === "scroll") && ancestor.scrollWidth > ancestor.clientWidth + 1;
			// Same for top and bottom: a vertical scroller between the text and its painted box (the box itself
			// included) that has more content past a side has scrolled that side's text, not padded it badly:
			// `.app`'s bottom under a `.pages` taller than the window (lint caps it at 16000px; 2026-12-02).
			const cut = this.scrolled_out(el, ancestor);
			const checked = (scrolls ? sides.filter(s => s === "top" || s === "bottom") : sides).filter(s => !cut.has(s));
			const pad = { top: parseFloat(cs.paddingTop), right: parseFloat(cs.paddingRight), bottom: parseFloat(cs.paddingBottom), left: parseFloat(cs.paddingLeft) };
			// A board preview (.l42-board-cols) shows a component shrunk with CSS `zoom` (L42Board.js,
			// --l42-z): getComputedStyle still reports the UNZOOMED padding (e.g. 20px), but
			// getBoundingClientRect reports the rendered, zoomed pixels a real 20px pad renders as only
			// ~5px on screen. Divide the on-screen gap back up by the zoom factor so it reads as what it
			// actually is at full size, instead of a false edge violation on every zoomed-out preview.
			const zoom = this.effective_zoom(ancestor);
				// Chromium's zoomed text metrics do not scale linearly, so under zoom a gap reads up to one screen
				// pixel (1/zoom CSS px) short of what it is at full size. Allow exactly that and no more; at zoom 1 there is none.
				const slack = zoom < 1 ? 1 / zoom : 0;
			// Text an overflow:hidden box clips (a nowrap title with an ellipsis) ends where that box ends, not where
			// its hidden tail would: the range rect runs on past the clip. Measure what is shown (blog rail, 2026-12-12).
			let clipL = -Infinity, clipR = Infinity;
			for (let n = el; n && n !== ancestor; n = n.parentElement){
				if (getComputedStyle(n).overflowX === "visible") continue;
				const b = n.getBoundingClientRect();
				clipL = Math.max(clipL, b.left); clipR = Math.min(clipR, b.right);
			}
			for (const raw of rects){
				const r = { top: raw.top, bottom: raw.bottom, height: raw.height, left: Math.max(raw.left, clipL), right: Math.min(raw.right, clipR) };
				r.width = r.right - r.left;
				if (r.width <= 0) continue;
				if (this.is_centered(r, pr)) continue;   // initials in an avatar, a number in a badge: deliberate, not an edge violation
				const near = {
					left: (r.left - pr.left) / zoom,
					right: (pr.right - r.right) / zoom,
					top: (r.top - pr.top) / zoom,
					bottom: (pr.bottom - r.bottom) / zoom,
				};
				for (const side of checked){
					if (near[side] >= 0 && near[side] + slack < threshold){
						if (pad[side] < 1){
							this.add("bg-no-pad", 2, "P0", ancestor, `painted box has no ${side} padding and text sits ${Math.round(near[side])}px from its ${side} edge`, Math.round(near[side]));
						} else {
							this.add("text-edge", 2, "P0", el, `text sits ${Math.round(near[side])}px from its painted ancestor's ${side} edge (under ${Math.round(threshold)}px)`, Math.round(near[side]));
						}
						break; // one finding per text rect is enough
					}
				}
			}
		}
	}

	pad_no_bg(){
		for (const el of this.els){
			if (this.is_painted(el)) continue;
			if (this.is_control(el)) continue;   // a native input/textarea/button has its own padding by design, not a wrapper mistake
			const cs = getComputedStyle(el);
			const pads = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"].map(k => parseFloat(cs[k]));
			if (Math.max(...pads) < 8) continue;
			const parent = el.parentElement;
			if (!parent || !this.is_painted(parent)) continue;
			const pcs = getComputedStyle(parent);
			const ppads = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"].map(k => parseFloat(pcs[k]));
			if (Math.max(...ppads) < 1) continue;
			this.add("pad-no-bg", 3, "P1", el, "unpainted wrapper has its own padding inside a painted, padded parent", Math.round(Math.max(...pads)));
		}
	}

	double_pad(){
		for (const el of this.els){
			if (!this.is_painted(el)) continue;
			const cs = getComputedStyle(el);
			const pads = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"].map(k => parseFloat(cs[k]));
			if (Math.max(...pads) < 1) continue;
			const children = [...el.children].filter(c => this.visible(c));
			if (!children.length) continue;
			const child = children[0];   // the only child, or the first child when it alone spans the row (checked below)
			if (!this.is_painted(child)) continue;
			const ccs = getComputedStyle(child);
			const cpads = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"].map(k => parseFloat(ccs[k]));
			if (Math.max(...cpads) < 1) continue;
			if (cs.backgroundColor !== ccs.backgroundColor) continue;
			const pads2 = ["paddingLeft", "paddingRight"].map(k => parseFloat(cs[k]));
			const contentWidth = el.getBoundingClientRect().width - pads2[0] - pads2[1];
			const cr = child.getBoundingClientRect();
			if (Math.abs(contentWidth - cr.width) > 4) continue; // child spans the parent's content width
			this.add("double-pad", 3, "P0", child, "painted padded box's only child is another painted padded box, same background: doubled padding", null);
		}
	}

	/* scrollWidth counts absolutely positioned descendants too: a resize grip that reaches out across its
	 * box's edge on purpose (ext/grip's .grip-start) is not content spilling. A spill is real only when an
	 * in-flow descendant ends past the box's right edge. */
	spills_in_flow(el){
		const right = el.getBoundingClientRect().right + 1;
		for (const d of el.querySelectorAll("*")){
			if (d.getBoundingClientRect().right <= right) continue;
			let out = false;
			for (let n = d; n && n !== el; n = n.parentElement){ if (/absolute|fixed/.test(getComputedStyle(n).position)){ out = true; break; } }
			if (!out) return true;
		}
		return false;
	}

	overflow(){
		const docEl = document.documentElement;
		if (docEl.scrollWidth > docEl.clientWidth + 1) this.add("overflow", 4, "P0", document.body, `page scrolls horizontally (scrollWidth ${docEl.scrollWidth} > clientWidth ${docEl.clientWidth})`, docEl.scrollWidth - docEl.clientWidth);
		for (const el of this.els){
			const cs = getComputedStyle(el);
			if (cs.overflowX === "auto" || cs.overflowX === "scroll") continue;
			// A text field scrolls its own value inside itself (Chrome reports a 7-character value as 922px in a
			// 920px input): its own scrollWidth is never a spill. Sticking out of its parent still counts, below.
			const field = el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !["checkbox", "radio", "range", "color", "button", "submit", "reset", "image", "file"].includes(el.type));
			if (!field && el.scrollWidth > el.clientWidth + 1 && cs.overflow !== "hidden" && cs.overflowX !== "hidden" && this.spills_in_flow(el)){
				this.add("overflow", 4, "P0", el, `content (${el.scrollWidth}px) spills past its own box (${el.clientWidth}px)`, el.scrollWidth - el.clientWidth);
			}
			// A display:contents parent (L42Image's `open` link) has no box of its own (0×0 at the origin), so measure
			// against the nearest ancestor that does.
			let parent = el.parentElement;
			while (parent && getComputedStyle(parent).display === "contents") parent = parent.parentElement;
			if (!parent) continue;
			const pcs = getComputedStyle(parent);
			if (pcs.overflowX === "auto" || pcs.overflowX === "scroll") continue;
			const r = el.getBoundingClientRect(), pr = parent.getBoundingClientRect();
			if (getComputedStyle(el).position === "absolute") continue;
			if (r.right > pr.right + 1){
				this.add("overflow", 4, "P0", el, `sticks out of its parent's right edge by ${Math.round(r.right - pr.right)}px`, Math.round(r.right - pr.right));
			}
		}
	}

	/* Law 4: a word too wide for its column, broken across two lines by overflow-wrap ("publis / h"). Nothing overflows, so
	 * no other check sees it, yet it is the plainest "this layout is broken" there is (2026-12-01: an h1 in a 50/50 split at
	 * 500 wide, and one in a half-width card at 1000, both P0 0 before this check). Natural words only: code, a url or a
	 * token with digits or symbols may break anywhere, and a break at a hyphen or a soft hyphen is a real hyphenation. */
	word_break(){
		const word = /[\p{L}\p{N}$€£][\p{L}\p{N}'’.,$€£%]+[\p{L}\p{N}%]/gu;   // words and numbers ("$48,200" split "$48,2 / 00" in a stat tile)
		for (const el of this.els){
			if (el.closest("pre, code, kbd, samp, textarea, .l42-code")) continue;
			for (const node of el.childNodes){
				if (node.nodeType !== 3 || !node.textContent.trim()) continue;
				const s = node.textContent;
				for (const m of s.matchAll(word)){
					const before = s[m.index - 1], after = s[m.index + m[0].length];
					if (/[\w/.@#:\\-]/.test(before ?? "") || /[\w/@#\\]/.test(after ?? "")) continue;   // part of a url, path, handle or code token
					const range = document.createRange();
					range.setStart(node, m.index);
					range.setEnd(node, m.index + m[0].length);
					const rects = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
					if (rects.length > 1 && rects.some(r => Math.abs(r.top - rects[0].top) > rects[0].height / 2)){
						this.add("word-break", 4, "P0", el, `the word "${m[0]}" breaks across two lines: its column is narrower than the word`, m[0]);
						break;
					}
				}
			}
		}
	}

	clip(){
		// Per axis, the ancestor that actually governs a cut-off is the NEAREST one whose overflow
		// on that axis isn't "visible" — not the nearest one that happens to be "hidden". A `pre`
		// that scrolls its own overflow (overflowX: auto) sits between the text and a farther
		// `overflow:hidden` card; the `pre` already explains the overflow (scroll to see it), so a
		// hidden ancestor beyond it is irrelevant. Stop at the first non-visible ancestor per axis:
		// "hidden" there is a real clip, "auto"/"scroll" there is a deliberate scroll box.
		const hidden_clipper = (el, axis) => {
			const prop = axis === "x" ? "overflowX" : "overflowY";
			for (let a = el.parentElement; a; a = a.parentElement){
				const v = getComputedStyle(a)[prop];
				if (v === "visible") continue;
				return v === "hidden" || v === "clip" ? a : null;   // clip cuts off exactly as hidden does, it just can't scroll
			}
			return null;
		};
		// All four sides (2026-12-01): a cover card whose words outgrew its fixed shape pushed its headline out of the TOP
		// (justify-content: flex-end), and a right/bottom-only test passed it with P0 0 at 500 wide.
		const out_x = (r, c) => r.right > c.right + 1 || r.left < c.left - 1;
		const out_y = (r, c) => r.bottom > c.bottom + 1 || r.top < c.top - 1;
		for (const el of this.els){
			const hasText = this.direct_text_rects(el).length > 0;
			if (!hasText && !this.is_control(el)) continue;
			const r = el.getBoundingClientRect();
			// A board frame (.l42-board, .l42-board-body, .l42-board-frame) is a Figma-style comparison
			// scaffold that renders a full component then deliberately zooms/clips it to a preview width
			// (--l42-z) — a fixed frame by design, the same exemption law 5 already grants
			// l42-screen-frame. `.closest(".l42-board")` only matched the literal class "l42-board", never
			// "l42-board-body"/"l42-board-frame" (a different class string) — the exemption never fired.
			const clipperX = hidden_clipper(el, "x");
			const clipperY = hidden_clipper(el, "y");
			const clippedX = clipperX && !clipperX.closest(".l42-board, .l42-board-body, .l42-board-frame") && out_x(r, clipperX.getBoundingClientRect());
			const clippedY = clipperY && !clipperY.closest(".l42-board, .l42-board-body, .l42-board-frame") && out_y(r, clipperY.getBoundingClientRect());
			if (clippedX || clippedY){
				this.add("clip", 4, "P0", el, "text or a control is cut off by an overflow:hidden ancestor", null);
			}
		}
		for (const el of this.els){
			const cs = getComputedStyle(el);
			if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1 && !el.closest(LintChecks.FRAME)){
				this.add("clip", 4, "P1", el, "text truncates with an ellipsis", null);
			}
		}
	}

	fixed_width_text(){
		for (const el of this.els){
			if (!this.direct_text_rects(el).length) continue;
			const inlineW = el.style.width;
			if (inlineW && inlineW.endsWith("px")){
				this.add("fixed-width-text", 8, "P1", el, `text element has a fixed inline width (${inlineW})`, inlineW);
				continue;
			}
			const cs = getComputedStyle(el);
			const w = parseFloat(cs.width);
			const parent = el.parentElement;
			if (!parent || !w) continue;
			const pw = parent.getBoundingClientRect().width;
			if (this.hugs_its_text(el, cs)) continue;
			if (cs.display === "table-cell") continue;   // a cell's width is its column's share of the table, never narrower than its row by mistake
			if (pw >= w * 2 && cs.display !== "inline" && cs.maxWidth === "none" && !cs.width.includes("%")){
				// heuristic only: a text box far narrower than a much wider parent, with no max-width rule to explain it
				if (w < 600 && pw > 900) this.add("fixed-width-text", 8, "P1", el, `text box (${Math.round(w)}px) is far narrower than its parent (${Math.round(pw)}px) with no max-width`, Math.round(w));
			}
		}
	}

	/* A narrow box is only a fixed width when it is wider than its text needs. A box that is exactly its single
	 * line of text plus its own padding got its width FROM the text (a shrink-to-fit span in a flex row, a link, an
	 * icon's ligature glyph): it has no width of its own. A small square holding one centred line (an avatar's
	 * initials) is a shape, not a text column. A wrapped paragraph (several lines) is never exempt. */
	hugs_its_text(el, cs){
		const rects = this.direct_text_rects(el);
		if (new Set(rects.map(r => Math.round(r.top))).size !== 1) return false;
		const box = el.getBoundingClientRect();
		const text_w = Math.max(...rects.map(r => r.width));
		const zoom = this.effective_zoom(el);
		const own = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce((n, k) => n + (parseFloat(cs[k]) || 0), 0) * zoom;
		if (box.width <= text_w + own + 2) return true;
		return Math.abs(box.width - box.height) <= 2 && box.width <= 64 && rects.length === 1 && this.is_centered(rects[0], box);
	}

	line_length(){
		const canvas = this._canvas ??= document.createElement("canvas");
		const ctx = canvas.getContext("2d");
		for (const el of this.els){
			const rects = this.direct_text_rects(el);
			if (!rects.length) continue;
			const cs = getComputedStyle(el);
			// Code is copied, not read: the 65ch cap is for prose, and a wrapped JSON line is no easier to take in at 65 than at 160.
			if (el.closest("pre, code") || /mono|courier/i.test(cs.fontFamily.split(",")[0])) continue;
			ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
			// The law's unit is `ch` (the width of "0"), the one `max-width: 65ch` is written in; "x" is about 15% narrower
			// and read a column held to exactly 65ch as 77 characters.
			const charW = ctx.measureText("0").width || 8;
			// A line the box clips (nowrap + overflow hidden, an ellipsis) is only as long as the box shows.
			const clips = cs.overflowX !== "visible" && el.scrollWidth > el.clientWidth + 1;
			const shown = clips ? el.getBoundingClientRect().width : Infinity;
			for (const r of rects){
				const chars = Math.min(r.width, shown) / charW;
				if (chars > 66) this.add("line-length", 8, "P1", el, `a text line is about ${Math.round(chars)} characters wide (cap ~65)`, Math.round(chars));
			}
		}
	}

	contrast(){
		for (const el of this.els){
			const rects = this.direct_text_rects(el);
			if (!rects.length) continue;
			const cs = getComputedStyle(el);
			if (cs.backgroundImage !== "none") continue; // over an image: skip
			if (el.closest("[data-logo]")) continue;     // a logo or brand mark: WCAG 1.4.3 sets no contrast minimum for logotypes
			let bgImgAncestor = false, node = el;
			while (node){ if (getComputedStyle(node).backgroundImage !== "none"){ bgImgAncestor = true; break; } node = node.parentElement; }
			if (bgImgAncestor) continue;
			const fg = this.parse_color(cs.color);
			if (!fg) continue;
			const bg = this.effective_bg(el);
			const ratio = this.contrast_ratio(fg, bg);
			const size = parseFloat(cs.fontSize);
			const bold = parseInt(cs.fontWeight) >= 700;
			const large = size >= 24 || (size >= 18.66 && bold);
			const min = large ? 3 : 4.5;
			if (ratio < min) this.add("contrast", 7, "P0", el, `text-to-background contrast is ${ratio.toFixed(2)}:1 (needs ${min}:1)`, Number(ratio.toFixed(2)));
		}
	}

	same_on_same(){
		for (const el of this.els){
			if (!this.is_painted(el)) continue;
			const cs = getComputedStyle(el);
			const pads = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"].map(k => parseFloat(cs[k]));
			if (Math.max(...pads) < 1) continue;
			const bw = ["borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth"].map(k => parseFloat(cs[k]));
			if (Math.max(...bw) > 0) continue;
			const own = this.parse_color(cs.backgroundColor);
			if (!own || own.a < 0.01) continue;
			const parent = el.parentElement;
			if (!parent) continue;
			// A screen frame stands in for a page and is painted section-fill, as in Figma; a band inside it matches that fill only in the preview.
			if (parent.closest(LintChecks.FRAME)) continue;
			const behind = this.effective_bg(parent);
			if (Math.abs(own.r - behind.r) < 3 && Math.abs(own.g - behind.g) < 3 && Math.abs(own.b - behind.b) < 3){
				this.add("same-on-same", 7, "P1", el, "painted, padded box's background matches the background behind it, with no border", null);
			}
		}
	}

	raw_color(){
		const scopes = this.root.querySelectorAll(".l42");
		if (!scopes.length) return;
		const names = new Set();
		for (const rule of this.all_style_rules()){
			for (let i = 0; i < rule.style.length; i++) if (rule.style[i].startsWith("--l42-")) names.add(rule.style[i]);
		}
		// The colour tokens resolve where they are SET: a light section inside a dark scope reads light tokens, and a
		// prime card pins its own (l42.css), so resolve them at the nearest [data-mode] or [data-prime] box (or the scope).
		// Every token is light-dark(light, dark) (phase 1): an unregistered custom property never evaluates that
		// function itself (getComputedStyle still returns the literal text, var()s substituted), so the branch is
		// picked here, by the root's own computed color-scheme, and stored as a plain "r,g,b" key — a raw string
		// compare against the element's real (already-resolved) rendered colour would never match the light-dark text.
		const cache = new Map();
		const known_at = (root) => {
			if (cache.has(root)) return cache.get(root);
			const cs = getComputedStyle(root), scheme = cs.colorScheme === "dark" ? "dark" : "light", known = new Set();
			for (const name of names){
				const v = cs.getPropertyValue(name).trim();
				const parsed = v && this.parse_color(v, scheme);   // every --l42- custom property whose resolved value IS a colour, not a name guess
				if (parsed) known.add(`${parsed.r},${parsed.g},${parsed.b}`);
			}
			cache.set(root, known);
			return known;
		};
		for (const scopeEl of scopes){
			if (!known_at(scopeEl).size) continue;
			for (const el of scopeEl.querySelectorAll("*")){
				if (!this.visible(el)) continue;
				const ecs = getComputedStyle(el);
				// A blend layer (mix-blend-mode, e.g. L42Image's tint) recolours a photo: its colour is image data, not a UI colour.
				if (ecs.mixBlendMode && ecs.mixBlendMode !== "normal") continue;
				const mode_root = el.closest("[data-mode], [data-prime]");
				const known = known_at(mode_root && scopeEl.contains(mode_root) ? mode_root : scopeEl);
				const checks = ["backgroundColor"];
				if (parseFloat(ecs.borderTopWidth) > 0) checks.push("borderTopColor");
				if (this.has_own_rule(el, "color")) checks.push("color");
				for (const prop of checks){
					const v = ecs[prop];
					const parsed = this.parse_color(v);   // a real rendered colour, already resolved — never light-dark() text
					if (!parsed || parsed.a < 0.01) continue;
					if (!known.has(`${parsed.r},${parsed.g},${parsed.b}`) && !this.color_close_to_known(parsed, known)){
						this.add("raw-color", 6, "P1", el, `${prop} (${v}) matches no --l42- colour token in scope`, v);
					}
				}
			}
		}
	}

	// knownSet: "r,g,b" keys (see raw_color's known_at) — already-resolved colours, never light-dark() text.
	color_close_to_known(parsed, knownSet){
		for (const k of knownSet){
			const [r, g, b] = k.split(",").map(Number), kc = { r, g, b };
			if (kc && Math.abs(kc.r - parsed.r) < 2 && Math.abs(kc.g - parsed.g) < 2 && Math.abs(kc.b - parsed.b) < 2) return true;
		}
		return false;
	}

	// Every .l42 that is not itself inside another .l42 (one page.jsonl content line's L42.scope() is a sibling
	// of the next, never nested in practice — checked live on /system/ and /results/css-theme/, 2026-12-01 — but
	// nesting is structurally possible: a "scope" node can be authored as a child of another). Walking only the
	// outermost one still reaches every nested box via querySelectorAll, without examining — and so without
	// possibly reporting — the same box twice at two different depths (once per enclosing scope).
	outer_l42_scopes(){
		return [...this.root.querySelectorAll(".l42")].filter(el => !el.parentElement?.closest(".l42"));
	}

	// Frozen (phase 1, 2026-12-01): the scale is container-driven now (l42.css); a data-scale attribute is
	// leftover from the old mobile/default/desktop modes and does nothing any more. Scoped to .l42 (like
	// raw_color/raw_space below) so a page's OWN scoped demo of what data-scale used to look like — not a
	// real kit box — doesn't trip it (design.localhost/results/css-theme/'s proof is explicitly "not the
	// system's": no .l42 class at all; its .app carries no .l42 either, checked live).
	data_scale(){
		for (const scopeEl of this.outer_l42_scopes()){
			for (const el of scopeEl.querySelectorAll("[data-scale]")){
				this.add("data-scale", null, "P0", el, `data-scale="${el.getAttribute("data-scale")}" is frozen: the scale is container-driven now, not a mode attribute`, el.getAttribute("data-scale"));
			}
		}
	}

	/* Law 11 (nest by darkening): at most 3 darken layers stacked on one opaque surface. Count the near-black,
	 * translucent (a < 1) ancestors — including the element itself — from the box up to the first OPAQUE
	 * background; past 3, the edge between layers has faded enough that it stops reading as a real nest.
	 * Scoped to .l42 for the same reason as data_scale() above: the css-theme proposal's own live proof
	 * deliberately nests its scoped demo CSS 4-5 deep to SHOW why the cap exists — not a real kit box. */
	darken_depth(){
		for (const scopeEl of this.outer_l42_scopes()) for (const el of scopeEl.querySelectorAll("*")){
			const own = this.parse_color(getComputedStyle(el).backgroundColor);
			if (!this.is_darken(own)) continue;   // only a box that IS a darken layer can be the deepest one to report from
			let depth = 0, node = el;
			while (node && node !== scopeEl.parentElement){
				const c = this.parse_color(getComputedStyle(node).backgroundColor);
				if (c && c.a > 0.01){
					if (c.a >= 0.999) break;   // the opaque floor: stop, it's not a darken layer itself
					if (this.is_darken(c)) depth++;
				}
				node = node.parentElement;
			}
			if (depth > 3) this.add("darken-depth", 11, "P0", el, `${depth} darken layers stacked on one opaque surface (at most 3)`, depth);
		}
	}

	// A near-black translucent fill (--l42-darken's own shape: #0000000d / #00000033), not just any translucent colour.
	is_darken(c){ return !!c && c.a > 0 && c.a < 0.999 && c.r < 10 && c.g < 10 && c.b < 10; }

	raw_space(){
		const scopes = this.root.querySelectorAll(".l42");
		for (const scopeEl of scopes){
			for (const el of scopeEl.querySelectorAll("*")){
				if (!this.visible(el)) continue;
				// A board scaffold (the Figma-board comparison grid) sets its own raw, zoom-compensated
				// gap (`calc(10px / var(--l42-z, 1))`) on purpose — it is dev scaffolding, not a styled
				// component, so it never resolves to a clean multiple of the scale. A native table cell
				// or `<code>` carries the browser's own UA padding, never an L42 spacing token.
				if (/l42-board-frame|l42-board-label/.test(el.className || "")) continue;
				// th/td/code are styled by the FRAMEWORK's own base content layer, not L42: framework.css
				// sets `th, td { padding: var(--pad-cell, 0.25em 0.75em) }`, a fixed, never-overridden em
				// value on an entirely different, pre-existing token system — markdown-rendered table and
				// code content was never meant to sit on the L42 quarter-scale grid. (Checked narrower first
				// — only the browser's own <=2px UA default — but these measured 5.6/12px, a real styled
				// value, just not an L42 one: the scope is wrong, not the value.)
				if (["TD", "TH", "CODE"].includes(el.tagName)) continue;
				const s = this.l42_scale_px(el);   // nearest scale to THIS element: nested cards can be a different scale
				if (!s) continue;
				const quarter = s / 4;
				const cs = getComputedStyle(el);
				for (const prop of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "gap", "rowGap", "columnGap"]){
					const v = parseFloat(cs[prop]);
					if (!v) continue;
					const steps = v / quarter;
					if (Math.abs(steps - Math.round(steps)) > 0.5 / quarter){
						this.add("raw-space", 6, "P1", el, `${prop} (${v}px) is not a multiple of the quarter scale step (${quarter.toFixed(1)}px)`, v);
					}
				}
			}
		}
	}

	/* Whether `el` itself (inline style or a matched CSS rule) sets `prop`, as opposed to just
	 * inheriting the browser default (black text, no border) — avoids flagging every untouched
	 * element's default `color` as an off-token colour. */
	has_own_rule(el, prop){
		if (el.style.getPropertyValue(prop)) return true;
		for (const rule of this.all_style_rules()){
			if (!rule.style.getPropertyValue(prop)) continue;
			try { if (el.matches(rule.selectorText)) return true; } catch {}
		}
		return false;
	}

	/* A matched CSS rule's own `height` (not min/max-height), excluding a custom property or a
	 * value that is itself `auto`/a percentage-of-content keyword. */
	css_fixed_height(el){
		let last = null;   // last match wins (document order): a later rule resetting height:auto clears an earlier px one
		for (const rule of this.all_style_rules()){
			const h = rule.style.getPropertyValue("height");
			if (!h) continue;
			let matches; try { matches = el.matches(rule.selectorText); } catch { continue; }
			if (!matches) continue;
			last = /px$/.test(h.trim()) ? h : null;
		}
		return last;
	}

	fixed_height(){
		for (const el of this.els){
			const inlineH = el.style.height;
			const inlineFixed = inlineH && inlineH.endsWith("px") ? inlineH : null;
			const h = inlineFixed || this.css_fixed_height(el);
			if (!h) continue;
			if (["IMG", "VIDEO", "CANVAS", "SVG", "IMAGE"].includes(el.tagName.toUpperCase())) continue;
			const cls = (el.className || "").toString();
			// .l42-board-body[data-fixed] is the same board-scaffold fixed frame as l42-screen-frame:
			// it holds a preview to a set height on purpose (L42Board.js), not a clipped-content bug.
			if (/l42-screen|l42-board-frame|l42-board-body|l42-icon/.test(cls) || el.closest(LintChecks.FRAME) || this.is_control(el)) continue;
			this.add("fixed-height", 5, "P1", el, `explicit fixed height (${h})`, h);
		}
	}

	/* Law 9 (above the fold): the first heading and the biggest image must land inside the real,
	 * un-grown viewport — not the screenshot-sized one `grow_to_content()` builds for the other
	 * checks — and the screen itself must be more ink than blank space. `window.innerWidth/Height`
	 * is whatever L42Lint.mjs actually sized the page to (1920x880, 3440x1240, or a plain width at
	 * 1000 for everything else); this never hardcodes a size itself. */
	fold(){
		const vw = window.innerWidth, vh = window.innerHeight;
		const heading = this.els.find(el => /^H[1-6]$/.test(el.tagName));
		if (heading){
			const r = heading.getBoundingClientRect();
			if (r.top < vh && r.bottom > vh) this.add("fold", null, "P0", heading, `the first heading ends at ${Math.round(r.bottom)}px, past the ${vh}px fold`, Math.round(r.bottom));
		}
		let largest = null, largestArea = 0;
		for (const el of this.els){
			if (el.tagName !== "IMG" && getComputedStyle(el).backgroundImage === "none") continue;
			const r = el.getBoundingClientRect();
			const area = r.width * r.height;
			if (area > largestArea){ largestArea = area; largest = { el, r }; }
		}
		if (largest && largest.r.top < vh && largest.r.bottom > vh){
			this.add("fold", null, "P0", largest.el, `the largest image ends at ${Math.round(largest.r.bottom)}px, past the ${vh}px fold`, Math.round(largest.r.bottom));
		}
		// A coarse grid sample (document.elementFromPoint), not a sum of rects: overlapping boxes
		// would double-count, and an exact outline-area tally would cost far more than this needs.
		const cols = 24, rows = 14;
		let painted = 0, total = 0;
		for (let i = 0; i < cols; i++){
			for (let j = 0; j < rows; j++){
				total++;
				const x = (i + 0.5) * vw / cols, y = (j + 0.5) * vh / rows;
				const el = document.elementFromPoint(x, y);
				if (el && this.point_painted(el)) painted++;
			}
		}
		const pct = total ? painted / total : 1;
		if (pct < 0.5) this.add("fold", null, "P0", document.body, `only ${Math.round(pct * 100)}% of the first screen (${vw}x${vh}) is painted (needs 50%)`, Math.round(pct * 100));
	}

	/* Is `el`, or anything behind it up the tree, real ink (a fill, an image, a border) rather than
	 * bare page background — fold()'s "50% painted" sample asks this at each grid point. */
	point_painted(el){
		for (let node = el; node && node.tagName; node = node.parentElement){
			if (this.is_painted(node)) return true;
			if (["IMG", "CANVAS", "VIDEO", "SVG", "IFRAME"].includes(node.tagName)) return true;
		}
		return [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
	}

	/* The element that actually scrolls the page: a div with its own overflow:auto/scroll (this
	 * app's `.pages`), or the document itself — found by behaviour, same test
	 * `design/tools/viewshots.mjs` already uses, never a hardcoded selector, so it works on any
	 * page's own scroll container. */
	find_scroller(){
		const all = [document.scrollingElement, ...document.querySelectorAll("*")];
		const candidates = all.filter(e => e && e.scrollHeight > e.clientHeight + 10 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)));
		candidates.sort((a, b) => b.scrollHeight - a.scrollHeight);
		return candidates[0] ?? null;
	}

	/* pinned: scroll the real scroller 600px and see what refuses to move. A fixed/sticky header
	 * or rail is normal UI chrome only when it is marked `data-pinned`; anything else over 40px
	 * tall that sits at the exact same spot after a real scroll is hiding whatever just scrolled
	 * under it — but only when it actually sits ON TOP OF the scrolled content. A sidebar nav or a
	 * side drawer is a separate column next to the scroller, not a cover over it, so it never hid
	 * anything by staying put; requiring the candidate's rect to overlap the scroller's own rect
	 * (both axes) is what tells those two cases apart (2026-12-04: without this, every page's
	 * sidebar and AI drawer fired 100+ false P0s each, found reviewing worktree/qf-3). */
	pinned(){
		const scroller = this.find_scroller();
		if (!scroller) return;
		const max = scroller.scrollHeight - scroller.clientHeight;
		if (max < 50) return;   // not enough content to meaningfully scroll
		const delta = Math.min(600, max);
		const vh = window.innerHeight;
		const sr = scroller.getBoundingClientRect();
		const before = this.els
			.filter(el => el !== scroller && !el.contains(scroller))
			.map(el => ({ el, r: el.getBoundingClientRect() }))
			.filter(({ r }) => r.height > 40 && r.bottom > 0 && r.top < vh
				&& r.right > sr.left && r.left < sr.right && r.bottom > sr.top && r.top < sr.bottom);
		const start = scroller.scrollTop;
		scroller.scrollTop = start + delta;
		for (const { el, r } of before){
			if (el.closest("[data-pinned]")) continue;
			const r2 = el.getBoundingClientRect();
			if (Math.abs(r2.top - r.top) < 1 && Math.abs(r2.left - r.left) < 1 && Math.abs(r2.height - r.height) < 1){
				this.add("pinned", null, "P0", el, `stays in place after the page scrolls ${Math.round(delta)}px (not marked data-pinned)`, Math.round(delta));
			}
		}
		scroller.scrollTop = start;
	}

	/* voids: a grid, a flex column-wrap, or a CSS multi-column block whose "columns" (same box,
	 * same left edge) end at noticeably different heights — a masonry whose last column fell
	 * short, leaving a blank gap the law never meant to allow — or a grid cell nothing was placed
	 * in. Bucketing direct children by their rendered left edge works the same way for all three
	 * layout mechanisms, without needing to special-case any one of them. */
	voids(){
		for (const el of this.els){
			const cs = getComputedStyle(el);
			const colCount = parseInt(cs.columnCount) || 0;
			const isGrid = cs.display === "grid" || cs.display === "inline-grid";
			const isFlexCol = (cs.display === "flex" || cs.display === "inline-flex") && cs.flexWrap !== "nowrap" && cs.flexDirection.startsWith("column");
			const isColumns = colCount > 1 || (cs.columnWidth !== "auto" && parseFloat(cs.columnWidth) > 0);
			if (!isGrid && !isFlexCol && !isColumns) continue;
			const children = [...el.children].filter(c => this.visible(c));
			if (children.length < 2) continue;
			const buckets = new Map();
			for (const c of children){
				const r = c.getBoundingClientRect();
				const key = Math.round(r.left);
				if (!buckets.has(key)) buckets.set(key, []);
				buckets.get(key).push(r);
			}
			if (buckets.size >= 2){
				// Relative to the container's own top, never the raw viewport bottom: two columns
				// starting 3000px down a long page still differ by only a few px from each other, and
				// comparing their absolute bottoms would swamp that real gap in the shared page offset.
				const top0 = el.getBoundingClientRect().top;
				const bottoms = [...buckets.values()].map(rects => Math.max(...rects.map(r => r.bottom)) - top0);
				const tallest = Math.max(...bottoms), shortest = Math.min(...bottoms);
				if (tallest > 0 && (tallest - shortest) / tallest > 0.25){
					this.add("voids", null, "P1", el, `sibling columns end ${Math.round(tallest - shortest)}px apart (${Math.round((tallest - shortest) / tallest * 100)}% of the tallest)`, Math.round(tallest - shortest));
				}
			}
			if (isGrid) this.empty_grid_cells(el);
		}
	}

	/* An explicit grid's own template, read back resolved to px by getComputedStyle: any cell no
	 * child's box overlaps is empty. Skipped on an implicit grid (no resolved template, or only one
	 * row and one column) — there is no fixed set of cells to check against. */
	empty_grid_cells(el){
		const cs = getComputedStyle(el);
		const cols = cs.gridTemplateColumns.split(" ").filter(Boolean).map(parseFloat);
		const rows = cs.gridTemplateRows.split(" ").filter(Boolean).map(parseFloat);
		if (!cols.length || !rows.length || cols.some(Number.isNaN) || rows.some(Number.isNaN)) return;
		if (cols.length < 2 && rows.length < 2) return;
		const r0 = el.getBoundingClientRect();
		const colGap = parseFloat(cs.columnGap) || 0, rowGap = parseFloat(cs.rowGap) || 0;
		const colSpans = []; let x = r0.left + parseFloat(cs.paddingLeft);
		for (const w of cols){ colSpans.push([x, x + w]); x += w + colGap; }
		const rowSpans = []; let y = r0.top + parseFloat(cs.paddingTop);
		for (const h of rows){ rowSpans.push([y, y + h]); y += h + rowGap; }
		const children = [...el.children].filter(c => this.visible(c));
		// Row-major reading order, same as auto-placed grid items flow. A trailing run of empty
		// cells after the LAST filled one is just unused capacity on a partial final row (a list
		// that ran out of items) — completely normal, not a hole. Only an empty cell with a filled
		// one somewhere after it in reading order is a real gap content was placed around.
		const cells = [];
		for (let ri = 0; ri < rowSpans.length; ri++){
			for (let ci = 0; ci < colSpans.length; ci++){
				const cx = (colSpans[ci][0] + colSpans[ci][1]) / 2, cy = (rowSpans[ri][0] + rowSpans[ri][1]) / 2;
				const covered = children.some(c => {
					const r = c.getBoundingClientRect();
					return r.left <= cx && r.right >= cx && r.top <= cy && r.bottom >= cy;
				});
				cells.push({ ri, ci, covered });
			}
		}
		let lastCovered = -1;
		cells.forEach((c, i) => { if (c.covered) lastCovered = i; });
		for (let i = 0; i < lastCovered; i++){
			const c = cells[i];
			if (!c.covered) this.add("voids", null, "P1", el, `empty grid cell at row ${c.ri + 1}, column ${c.ci + 1}`, `${c.ri + 1},${c.ci + 1}`);
		}
	}
}

if (typeof module !== "undefined") module.exports = LintChecks;
