// For the top 40 P0 buckets, open one example page per distinct example_url (15 pages),
// find the example_selector's element, read getComputedStyle for the property relevant to
// its check, and find the last matching CSSOM rule (file + selector) that sets it.
// node public/framework/ai/sessions/2026/11/30/spawned/mastermind-monorepo-lint/audit/source-rules.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
function repoRoot(){
	let dir = HERE;
	for (let i = 0; i < 20; i++){
		if (fs.existsSync(path.join(dir, ".git"))) return dir;
		dir = path.dirname(dir);
	}
	throw new Error("repo root not found");
}
const REPO = repoRoot();
const { default: Browser } = await import(pathToFileURL(path.join(REPO, "Server", "Browser.mjs")).href);

const summary = JSON.parse(fs.readFileSync(path.join(HERE, process.env.AUDIT_SUMMARY_FILE || "summary.json"), "utf8"));
const top40 = summary.buckets_P0.slice(0, 40);

// which computed property is the "offending" one, per check
const PROP_FOR_CHECK = {
	"text-edge": "padding",
	"bg-no-pad": "padding",
	"contrast": "color,background-color",
	"clip": "overflow,overflow-x,overflow-y",
	"overflow": "overflow,overflow-x,overflow-y",
};

const byUrl = new Map();
for (const b of top40){
	if (!byUrl.has(b.example_url)) byUrl.set(b.example_url, []);
	byUrl.get(b.example_url).push(b);
}

const browser = await Browser.browser();
const results = [];

for (const [url, buckets] of byUrl){
	// L42Lint's own findings only name a bare tag/class selector (e.g. "code"), which can match
	// many elements on one page; the finding's rect (viewport-relative, captured by the lint tool
	// at a tall viewport) pins down the ONE flagged element via elementFromPoint instead.
	const width = buckets[0].example_width || 1000;
	const page = await browser.newPage({ viewport: { width, height: 8000 } });
	try {
		await page.goto(`http://monorepo.localhost${url}`, { waitUntil: "load", timeout: 20000 });
		await page.waitForTimeout(300);
		for (const b of buckets){
			const props = (PROP_FOR_CHECK[b.check] || "").split(",").filter(Boolean);
			let r;
			try {
				r = await page.evaluate(({ selector, props, check, rect }) => {
					function ruleSourceFor(el, prop){
						// walk every stylesheet, find the LAST rule (source-order ~ specificity proxy)
						// whose selector matches el and which sets this property.
						let found = null;
						for (const sheet of document.styleSheets){
							let rules;
							try { rules = sheet.cssRules; } catch { continue; }
							if (!rules) continue;
							for (const rule of rules){
								if (!rule.selectorText || !rule.style) continue;
								let matches = false;
								try { matches = el.matches(rule.selectorText); } catch { matches = false; }
								if (!matches) continue;
								// a rule can set the longhand (overflow-x/-y) instead of the shorthand we're
								// asking about; check both so "overflow" lookups still find a hit.
								let val = rule.style.getPropertyValue(prop);
								if (!val && prop === "overflow"){
									val = rule.style.getPropertyValue("overflow-x") || rule.style.getPropertyValue("overflow-y");
								}
								if (!val && prop === "padding"){
									val = ["padding-top", "padding-right", "padding-bottom", "padding-left"]
										.map(p => rule.style.getPropertyValue(p)).find(Boolean);
								}
								if (!val) continue;
								found = { file: sheet.href ? sheet.href.replace(location.origin, "") : "(inline)", selector: rule.selectorText, value: val };
							}
						}
						return found;
					}
					// color/background-color are usually set on an ANCESTOR, not the flagged element
					// itself (color inherits; an ancestor's background paints behind this text) — walk up.
					function ruleSourceUp(el, prop){
						let node = el;
						for (let i = 0; i < 10 && node; i++){
							const found = ruleSourceFor(node, prop);
							if (found) return { ...found, on: node === el ? "(self)" : `${node.tagName.toLowerCase()}.${node.className || ""}`.replace(/\.$/, "") };
							node = node.parentElement;
						}
						return null;
					}
					let el = null;
					if (rect) el = document.elementFromPoint(rect.x + rect.w / 2, rect.y + rect.h / 2);
					if (!el || !el.matches(selector)) el = el?.closest(selector) || document.querySelector(selector);
					if (!el) return { error: "no element for selector" };
					const cs = getComputedStyle(el);
					const computed = {};
					const sources = {};
					for (const prop of props){
						computed[prop] = cs.getPropertyValue(prop);
						sources[prop] = (check === "contrast") ? ruleSourceUp(el, prop) : ruleSourceFor(el, prop);
					}
					// for padding checks, also look at the parent (the "painted ancestor")
					if (check === "text-edge" || check === "bg-no-pad"){
						const parent = el.parentElement;
						if (parent){
							const pcs = getComputedStyle(parent);
							computed["parent.padding"] = pcs.getPropertyValue("padding");
							sources["parent.padding"] = ruleSourceFor(parent, "padding");
						}
					}
					// for clip/overflow, walk up to find the ancestor whose overflow is hidden/clipping
					if (check === "clip" || check === "overflow"){
						let anc = el.parentElement, hit = null;
						for (let i = 0; i < 8 && anc; i++){
							const acs = getComputedStyle(anc);
							if (acs.overflow === "hidden" || acs.overflowX === "hidden" || acs.overflowY === "hidden"){
								hit = { tag: anc.tagName.toLowerCase(), cls: anc.className, overflow: acs.overflow, source: ruleSourceUp(anc, "overflow") };
								break;
							}
							anc = anc.parentElement;
						}
						computed["clipping-ancestor"] = hit;
					}
					return { computed, sources };
				}, { selector: b.example_selector, props, check: b.check, rect: b.example_rect });
			} catch (e){
				r = { error: e.message.split("\n")[0] };
			}
			results.push({ check: b.check, key: b.key, url, selector: b.example_selector, ...r });
		}
	} catch (e){
		for (const b of buckets) results.push({ check: b.check, key: b.key, url, selector: b.example_selector, error: e.message.split("\n")[0] });
	} finally {
		await page.close();
	}
}

await Browser.close();

const outFile = process.env.AUDIT_SOURCE_RULES_FILE || "source-rules.json";
fs.writeFileSync(path.join(HERE, outFile), JSON.stringify(results, null, 2) + "\n");
console.log(`wrote ${outFile}: ${results.length} bucket lookups over ${byUrl.size} pages`);
