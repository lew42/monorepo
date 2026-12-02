// node L42.test.mjs [base-url] — the lean core test of Lew42 v3: build one small tree from JSON (as a page.jsonl part does) in a
// headless page, and check the DOM each component makes. Needs the global playwright and the dev server (monorepo.localhost).
import { browser as get_browser } from "../../../Server/Browser.mjs";

const base = process.argv[2] ?? process.env.SITE_URL ?? "http://monorepo.localhost";
const browser = await get_browser();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
await page.goto(base + "/framework/lew42/l42.css");   // any url on the origin, so the imports resolve

const got = await page.evaluate(async () => {
	const { default: L42 } = await import("/framework/lew42/L42.js");
	// A real page always carries framework.css too (base theme's `a * { cursor: pointer }`, a UA-gap fix) — load it
	// here as well, or a cursor rule that only beats framework.css in isolation passes the test and fails the site.
	await new Promise(res => {
		const link = document.createElement("link");
		link.rel = "stylesheet"; link.href = "/framework/framework.css";
		link.onload = link.onerror = res;
		document.head.append(link);
	});
	const box = document.createElement("div");
	box.className = "l42";
	document.body.append(box);
	const add = node => { const v = L42.build(node); box.append(v.el); return v.el; };
	const q = (el, sel) => el.querySelector(sel);
	// There's no fixed Mobile/Default/Desktop step any more (phase 1, 2026-12-01): --l42-s follows the SCREEN
	// (the owner's call, padding decision 6 — a reader's type size is a property of their screen, not whatever
	// box holds it), while --l42-pad/--l42-gap follow the box's OWN container. Either way a px expectation has to
	// be measured, not hard-coded, since both depend on this test's actual viewport/layout. Same trick as
	// Tokens.js's read_px: a plain child's width, set to the token, measures it in px wherever it's appended.
	const px = (parent, name) => { const m = document.createElement("div"); m.style.cssText = `width:var(--l42-${name})`; parent.appendChild(m); const v = parseFloat(getComputedStyle(m).width); m.remove(); return v; };
	const card = add({ is: "card", title: "Hi", buttons: ["Cancel", { label: "Save", role: "primary" }] });
	const unknown = add({ is: "stack", children: [{ is: "nope" }] });
	const section = add({ is: "section", center: true, tile: 512, image: "/x.jpg", row: true });
	const squeeze = add({ is: "section", squeeze: true });
	const squeezeTo = add({ is: "section", squeeze: "28em", children: [{ is: "card", title: "Sign in" }] });
	const table = add({ is: "table", columns: ["Name", { label: "Amount", align: "end" }], rows: [["Ana", "$120"], ["Kenji", { is: "pill", label: "Paid" }]] });
	const darkenSection = add({ is: "section", darken: true });
	const sectionCard = add({ is: "card", section: true, title: "p" });
	const stat = add({ is: "stat", value: "42", label: "Tasks" });
	const statFlip = add({ is: "stat", flip: true, value: "42", label: "Tasks" });
	const statIcon = add({ is: "stat", icon: "check_circle", label: "Fast", sub: "Small pages, few parts." });
	const stack = add({ is: "stack", row: true, align: "start", children: ["# Title", "Body"] });
	const mdText = add({ is: "text", md: true, text: "A **bold** word, `code`, [a link](/x/) and <b>not html</b>." });
	const wrapList = add({ is: "list", wrap: true, items: [{ label: "A whole sentence that would end in an ellipsis on one line" }] });
	const splitStack = add({ is: "stack", row: true, split: true, children: ["a", "b"] });
	const splitButtons = add({ is: "buttons", split: true, buttons: ["Cancel", "Save"] });
	const field = add({ is: "field", label: "Email" });
	const fieldOutline = add({ is: "field", outline: true, label: "Email" });
	const swatchItem = add({ is: "item", swatch: "#ff7950", label: "prime" });
	const darkenCard = add({ is: "card", darken: true, title: "p" });
	const primeCard = add({ is: "card", prime: true, title: "p" });
	const modeDarkCard = add({ is: "card", mode: "dark", title: "p" });
	const coverCard = add({ is: "card", cover: true, image: "/x.jpg", title: "p" });
	const capCard = add({ is: "card", cover: true, cap: true, image: "/x.jpg", title: "p" });
	const fixedShell = add({ is: "shell", height: 1080, scroll: true, left: { is: "sidebar" }, children: ["body"] });
	const wideShell = add({ is: "shell", left: { is: "sidebar" }, right: { is: "sidebar" }, children: ["body"] });
	wideShell.style.width = "1920px";
	const sideShell = add({ is: "shell", side: 360, left: { is: "sidebar" }, right: { is: "sidebar" }, children: ["body"] });
	sideShell.style.width = "1920px";
	const image = add({ is: "section", children: [{ is: "image", src: "/s.png", cutout: "head", crop: 2, tint: { mask: "/m.png", color: "#B5532E", shade: 0.81 } }] });
	const board = add({ is: "board", file: "F", frames: [
		{ name: "A", col: 1, node: { is: "card", title: "a" } },
		{ name: "B", col: 1, height: 1080, scroll: true, node: { is: "card", title: "b" } },
		{ name: "C", col: 2, figma: "1:2", node: { is: "card", title: "c" } } ] });
	const navbar = add({ is: "navbar", brand: { title: "Lew42", icon: "hexagon" } });
	const sidebar = add({ is: "sidebar", children: [{ is: "list", title: "Studio", items: ["Home"] }] });
	const gapOff = add({ is: "stack", children: ["a", "b"] }), gapPad = add({ is: "stack", gap: "pad", children: ["a", "b"] });
	const bottomSection = add({ is: "section", bottom: true });
	const fillOff = add({ is: "buttons", buttons: ["Save for later", "Read the story"] });
	const fillOn = add({ is: "buttons", fill: true, buttons: ["Save for later", "Read the story"] });
	fillOff.style.width = fillOn.style.width = "396px";
	const bigTitle = add({ is: "list", title: "Studio", size: "h3", items: [{ label: "Home", value: "12" }] });
	const darkBox = document.createElement("div");
	darkBox.dataset.mode = "dark";
	box.append(darkBox);
	const darkPrime = L42.build({ is: "card", prime: true, kicker: "K", title: "p", buttons: ["Go"] }).el;
	darkBox.append(darkPrime);
	const fillAlone = add({ is: "image", src: "/x.jpg", fill: true, ratio: "2/1" });
	fillAlone.style.width = "400px";
	const openTrue = add({ is: "image", src: "/o.jpg", open: true });
	const openUrl = add({ is: "image", src: "/o.jpg", open: "/full.jpg" });
	const plain = add({ is: "image", src: "/o.jpg" });
	const foldNode ={ is: "section", row: true, ratio: "2/1", fold: true, children: [{ is: "card", title: "Meet Sofia" }, { is: "image", src: "/s.png", cutout: "head", crop: 2 }] };
	const foldMobile = L42.build(foldNode).el, foldWide = L42.build(foldNode).el;
	foldMobile.style.width = "400px";
	foldWide.style.width = "1200px";
	box.append(foldMobile, foldWide);
	await new Promise(r => setTimeout(r, 200));   // the stylesheet <link> loads async; field_border reads a computed style, which needs it in
	const img = q(image, ".l42-image"), tints = [...img.querySelectorAll(".l42-recolor")];
	const frames = [...board.querySelectorAll(".l42-board-frame")], bodies = [...board.querySelectorAll(".l42-board-body")];
	const openLink = q(openTrue, ".l42-image > a");
	return {
		card_class: card.className, card_title: q(card, "h1,h2,h3,h4")?.textContent, card_buttons: card.querySelectorAll(".l42-button").length,
		unknown: unknown.textContent.startsWith('Unknown component "nope"'),
		section_center: section.hasAttribute("data-center"), section_tile: section.hasAttribute("data-tile"), section_size: section.style.backgroundSize,
		stack_align: stack.dataset.align, stack_dir: stack.dataset.dir, stack_h1: q(stack, "h1")?.textContent,
		cutout: img.dataset.cutout, crop: img.style.getPropertyValue("--l42-crop"), tints: tints.length,
		shade_first: tints[0]?.hasAttribute("data-shade"), tint_colour: tints[1]?.style.backgroundColor,
		frames: frames.length, col_starts: frames.map(f => f.hasAttribute("data-col-start")),
		fixed: bodies[1].style.height, fixed_attr: bodies[1].hasAttribute("data-fixed"), scroll: bodies[1].hasAttribute("data-scroll"),
		figma_links: board.querySelectorAll(".l42-board-label a").length,
		squeeze: squeeze.hasAttribute("data-squeeze"),
		fill_alone: Math.round(fillAlone.getBoundingClientRect().height),
		open_href: openLink?.getAttribute("href"), open_target: openLink?.getAttribute("target"), open_rel: openLink?.getAttribute("rel"),
		open_nested_img: q(openTrue, ".l42-image > a > img")?.getAttribute("src"), open_cursor: openLink && getComputedStyle(q(openLink, "img")).cursor,
		open_url: q(openUrl, ".l42-image > a")?.getAttribute("href"),
		plain_no_link: q(plain, ".l42-image > a") == null,
		fold: [foldWide.style.getPropertyValue("--l42-stage-ratio"), foldWide.hasAttribute("data-folded"), getComputedStyle(foldWide).flexDirection,
			foldMobile.hasAttribute("data-folded"), getComputedStyle(foldMobile).flexDirection, getComputedStyle(foldMobile).aspectRatio],
		// 28em resolves against squeezeTo's OWN font-size (inherited by the card, which sets none of its own).
		squeeze_to: [squeezeTo.style.getPropertyValue("--l42-squeeze"), parseFloat(getComputedStyle(q(squeezeTo, ".l42-card")).maxWidth), 28 * parseFloat(getComputedStyle(squeezeTo).fontSize)],
		table: [table.tagName, table.querySelectorAll("th").length, table.querySelectorAll("tbody tr").length, q(table, "td[data-align=end]")?.textContent, q(table, "td .l42-pill")?.textContent],
		darken: darkenSection.hasAttribute("data-darken"),
		section_card: sectionCard.hasAttribute("data-section"),
		stat_value: q(stat, ".l42-stat-value")?.textContent, stat_label: q(stat, "h4")?.textContent,
		stat_value_first: stat.children[0].classList.contains("l42-stat-value"),
		stat_flip_value_first: statFlip.children[0].classList.contains("l42-stat-value"),
		stat_icon: q(statIcon, ".l42-stat-icon") != null, stat_icon_no_value: q(statIcon, ".l42-stat-value") == null, stat_icon_label: q(statIcon, ".l42-label")?.textContent,
		md_text: [q(mdText, "strong")?.textContent, q(mdText, "code")?.textContent, q(mdText, "a")?.getAttribute("href"), q(mdText, "b") == null],
		wrap_list: [wrapList.hasAttribute("data-wrap"), getComputedStyle(q(wrapList, ".l42-item-text > .l42-t")).whiteSpace],
		split_stack: splitStack.hasAttribute("data-split"), split_buttons: splitButtons.hasAttribute("data-split"),
		field_border: getComputedStyle(q(field, ".l42-field-box")).boxShadow.includes("rgba(0, 0, 0, 0)"),
		field_outline_border: getComputedStyle(q(fieldOutline, ".l42-field-box")).boxShadow.includes("rgba(0, 0, 0, 0)"),
		swatch: q(swatchItem, ".l42-item-swatch")?.style.background,
		darken_card: darkenCard.hasAttribute("data-darken"), prime_card: primeCard.hasAttribute("data-prime"),
		mode_dark_bg: getComputedStyle(modeDarkCard).backgroundColor, cover_bg: getComputedStyle(coverCard).backgroundColor,
		cover_cap: [getComputedStyle(coverCard).maxHeight, getComputedStyle(capCard).maxHeight !== "none"],
		brand_logo: q(navbar, ".l42-navbar-brand > .l42-icon")?.hasAttribute("data-logo"),
		// --l42-size-1 (= --l42-s) follows the screen, not the sidebar's own container width, so measuring it
		// inside the sidebar or inside box gives the same number either way — this just matches where the real
		// padding is read (q(sidebar, ...)), for a reader who doesn't already know that.
		sidebar_head_pad: [parseFloat(getComputedStyle(q(sidebar, ".l42-list > h4")).paddingTop), px(sidebar, "size-1")],
		list_title_off: q(sidebar, ".l42-list-title")?.tagName, list_title_on: q(bigTitle, ".l42-list-title")?.tagName,
		// gapOff/gapPad are both direct children of box (no container of their own), same context as px(box, ...).
		stack_gap_off: [parseFloat(getComputedStyle(gapOff).rowGap), px(box, "gap")], stack_gap_pad: [parseFloat(getComputedStyle(gapPad).rowGap), px(box, "pad")],
		section_bottom_off: section.hasAttribute("data-bottom"), section_bottom_on: getComputedStyle(bottomSection).justifyContent,
		fill_off: [...fillOff.children].map(b => Math.round(b.getBoundingClientRect().width)).every(w => w < 190),
		// fillOn is a direct child of box too: the row's own gap is --l42-size-1 in that same context.
		fill_on: [...fillOn.children].map(b => Math.round(b.getBoundingClientRect().width)), fill_on_expected: Math.round((396 - px(box, "size-1")) / 2),
		item_value_small: q(bigTitle, ".l42-item-value")?.classList.contains("l42-small"),
		dark_prime_kicker: getComputedStyle(q(darkPrime, "h4")).color, dark_prime_button: getComputedStyle(q(darkPrime, ".l42-button")).backgroundColor,
		shell_side_off: getComputedStyle(q(wideShell, ".l42-sidebar")).width, shell_side_on: getComputedStyle(q(sideShell, ".l42-sidebar")).width,
		shell_height: fixedShell.style.height, shell_fixed: fixedShell.hasAttribute("data-fixed"), shell_scroll: fixedShell.hasAttribute("data-scroll"),
	};
});
await browser.close();

let pass = 0, fail = 0;
const eq = (a, b, what) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${ok ? "" : `  got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };
eq(got.card_class.includes("l42-card"), true, "card: one class from its own name");
eq(got.card_title, "Hi", "card: the title");
eq(got.card_buttons, 2, "card: a button per label");
eq(got.unknown, true, "build: an unknown type says so instead of throwing");
eq([got.section_center, got.section_tile, got.section_size], [true, true, "512px"], "section: center and tile");
eq([got.stack_align, got.stack_dir, got.stack_h1], ["start", "row", "Title"], "stack: align, row, a '# ' string is an h1");
eq([got.cutout, got.crop], ["head", "2"], "image: cutout head and crop");
eq([got.tints, got.shade_first, got.tint_colour], [2, true, "rgb(181, 83, 46)"], "image: tint = a shade layer, then the colour");
eq([got.frames, got.col_starts], [3, [true, false, true]], "board: a frame each, a column start where col changes");
eq([got.fixed, got.fixed_attr, got.scroll], ["1080px", true, true], "board: a fixed-height, scrolling frame");
eq(got.figma_links, 1, "board: Open in Figma only where the frame names a node");
eq(got.squeeze, true, "section: squeeze sets data-squeeze");
eq([got.squeeze_to[0], got.squeeze_to[1]], ["28em", got.squeeze_to[2]], "section: squeeze \"28em\" stops its content at 28 × its own font-size (--l42-s follows the screen now, not a fixed Default step)");
eq(got.fill_alone, 200, "image: fill with a ratio keeps that ratio as its height when nothing stretches it (400 wide, 2/1)");
eq([got.open_href, got.open_target, got.open_rel, got.open_nested_img], ["/o.jpg", "_blank", "noopener", "/o.jpg"], "image: open: true wraps the img in a real link to its own src");
eq(got.open_cursor, "zoom-in", "image: open shows a zoom-in cursor through the display:contents anchor");
eq(got.open_url, "/full.jpg", "image: open: \"<url>\" links there instead of src");
eq(got.plain_no_link, true, "image: no open, no link — opt-in only");
eq(got.fold,["2/1", false, "row", true, "column", "auto"], "section: fold keeps a wide cutout stage's ratio and row; under 760px of its own width it stacks with no ratio");
eq(got.table,["TABLE", 2, 2, "$120", "Paid"], "table: a heading per column, a row per row, align end, a node in a cell");
eq(got.darken, true, "section: darken sets data-darken");
eq(got.section_card, true, "card: section sets data-section");
eq([got.stat_value, got.stat_label, got.stat_value_first], ["42", "Tasks", false], "stat: the label above the value, by default");
eq(got.stat_flip_value_first, true, "stat: flip puts the value above the label");
eq([got.stat_icon, got.stat_icon_no_value, got.stat_icon_label], [true, true, "Fast"], "stat: an icon instead of a value");
eq(got.md_text, ["bold", "code", "/x/", true], "text: md reads **bold**, `code` and a [link](url) as DOM nodes, and leaves html as text");
eq(got.wrap_list, [true, "normal"], "list: wrap lets item text wrap instead of ending in an ellipsis");
eq([got.split_stack, got.split_buttons], [true, true], "stack and buttons: split sets data-split");
eq(got.field_border, true, "field: no border by default, until focus");
eq(got.field_outline_border, false, "field: outline always shows a border");
eq(got.swatch, "rgb(255, 121, 80)", "item: swatch paints a colour chip");
eq([got.darken_card, got.prime_card], [true, true], "card: darken and prime set their data attrs");
eq(got.mode_dark_bg, "rgb(67, 62, 55)", "card: a card forced dark (not nested in a dark parent) is solid dark, not a translucent grey");
eq(got.cover_bg, "rgb(0, 0, 0)", "card: cover stays black under its photo, unaffected by the mode-dark fix");
eq(got.cover_cap, ["none", true], "card: cap holds a cover card at the first screen; without it a cover keeps its ratio");
eq([got.shell_height, got.shell_fixed, got.shell_scroll], ["1080px", true, true], "shell: height and scroll fix its own height, no board needed");
eq([got.shell_side_off, got.shell_side_on], ["384px", "360px"], "shell: side is off by default (20% of 1920), on it fixes each sidebar column");
eq(got.brand_logo, true, "navbar: the brand icon is marked data-logo (a logo mark, exempt from the contrast lint)");
eq(Math.round(got.sidebar_head_pad[0]), Math.round(got.sidebar_head_pad[1]), "sidebar: a list heading starts one --l42-size-1 below the sidebar edge (--l42-s follows the screen now, not a fixed Mobile step)");
eq([got.list_title_off, got.list_title_on], ["H4", "H3"], "list: the title is h4 by default, size sets its style");
eq([Math.round(got.stack_gap_off[0]), Math.round(got.stack_gap_pad[0])], [Math.round(got.stack_gap_off[1]), Math.round(got.stack_gap_pad[1])], "stack: the gap follows --l42-gap in its own context (no fixed Desktop step any more); gap pad follows --l42-pad");
eq([got.section_bottom_off, got.section_bottom_on], [false, "flex-end"], "section: bottom is off by default, on it puts the content at the bottom");
eq(got.fill_off, true, "buttons: hug their words by default");
eq(got.fill_on, [got.fill_on_expected, got.fill_on_expected], "buttons: fill shares a 396 row evenly, less one --l42-size-1 gap (no longer a fixed 190 + 190 — --l42-s follows the screen now)");
eq(got.item_value_small, true, "item: the value is small text (Figma Row Meta)");
eq([got.dark_prime_kicker, got.dark_prime_button], ["rgba(0, 0, 0, 0.55)", "rgba(0, 0, 0, 0.05)"], "card: prime in Dark keeps the Light muted and darken (prime is the same orange in both modes)");
eq(errors, [], "no page errors");
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
