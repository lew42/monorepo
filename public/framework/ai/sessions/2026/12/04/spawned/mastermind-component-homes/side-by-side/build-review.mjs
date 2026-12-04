// Builds review.html from notes/*.md and shots/*.png: node build-review.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pairs = ["badge", "avatar", "icon", "text", "card", "stats", "item", "tags", "accordion", "table", "controls", "field", "toolbar", "panel", "section", "words", "tree", "background"];
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\((shots\/[^)]+)\)/g, '<a href="$2">$1</a>');

const kind = v => { const m = v.replace(/^\W*verdict:?\W*/i, "").toLowerCase().match(/^(not a pair|keep old|keep new|merge)/); return m ? m[1] : "?"; };
const rows = [], sections = [];

for (const p of pairs) {
	const f = join(here, "notes", p + ".md");
	if (!existsSync(f)) { rows.push(`<tr><td>${p}</td><td>not done</td><td></td></tr>`); continue; }
	const md = readFileSync(f, "utf8");
	const verdict = (md.split("\n").find(l => /verdict/i.test(l)) ?? "").replace(/^\W*verdict:?\W*/i, "").replace(/^\W+/, "");
	const k = kind(md.split("\n").find(l => /verdict/i.test(l)) ?? "");
	const rest = verdict.replace(/\*\*/g, "").replace(/^(not a pair|keep old|keep new|merge)\W*/i, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
	const lead = rest.length > 240 ? rest.slice(0, 240).replace(/\s\S*$/, "") + "…" : rest;
	rows.push(`<tr><td><a href="#${p}">${p}</a></td><td><b>${k}</b></td><td>${inline(lead)}</td></tr>`);
	const shot = (w, m, s) => `<a href="shots/${p}-${w}-${m}-${s}.png"><img loading="lazy" src="shots/${p}-${w}-${m}-${s}.png" alt="${p} ${s} ${w}px ${m}"></a>`;
	const grid = [500, 1920].flatMap(w => ["light", "dark"].map(m => `<div class="cell"><h4>${w}px, ${m}</h4><div class="two"><div><small>old</small>${shot(w, m, "old")}</div><div><small>new</small>${shot(w, m, "new")}</div></div></div>`)).join("");
	const body = md.split("\n").slice(1).filter(l => l.trim()).map(l => `<li>${inline(l.replace(/^-\s*/, ""))}</li>`).join("");
	sections.push(`<section id="${p}"><h2>${p}: ${k}</h2><ul>${body}</ul><p><a href="harness.html?pair=${p}&side=old&mode=light">live old</a> · <a href="harness.html?pair=${p}&side=new&mode=light">live new</a></p>${grid}</section>`);
}

writeFileSync(join(here, "review.html"), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Old ui/ against new L42: side by side</title>
<style>
* { box-sizing: border-box; }
body { font: 16px/1.5 system-ui, sans-serif; margin: 0 auto; padding: 1rem; max-width: 1200px; color: #222; background: #fff; }
table { border-collapse: collapse; width: 100%; } td, th { border-bottom: 1px solid #ddd; padding: .75rem 1rem; text-align: left; vertical-align: top; }
li { overflow-wrap: anywhere; }
section { margin-top: 3rem; } .cell { margin: 1rem 0; } .two { display: flex; flex-wrap: wrap; gap: 1rem; } .two > div { flex: 1 1 20rem; min-width: 0; }
img { max-width: 100%; height: auto; border: 1px solid #ddd; display: block; } small { color: #666; } code { font-family: ui-monospace, monospace; font-size: .92em; }
</style></head><body>
<h1>Old ui/ against new L42, side by side</h1>
<p>Each pair is drawn from the same content at 500 and 1920 pixels, light and dark, old on the left, new on the right. Click a shot for full size. The verdict table comes first.</p>
<table><thead><tr><th>pair</th><th>verdict</th><th>in one sentence</th></tr></thead><tbody>${rows.join("")}</tbody></table>
${sections.join("")}
</body></html>
`);
console.log("review.html:", pairs.length, "pairs");
