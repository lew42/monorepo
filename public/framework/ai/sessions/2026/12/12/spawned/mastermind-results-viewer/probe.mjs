// Viewer probe: shots + scroll overflow numbers for the Generation viewer at 400/1920/3440.
// node probe.mjs <tag> [url...]   ->  shots/<slug>-<w>-<tag>.png, and one JSON line per shot on stdout
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { default: Browser } = await import(pathToFileURL("C:/Code/lew42/monorepo/Server/Browser.mjs").href);
const [tag = "now", ...urls] = process.argv.slice(2);
if (!urls.length) urls.push("http://design.localhost/results/shoulder-mouse/pv4-11/", "http://design.localhost/results/shoulder-mouse/sm-03/");
const out = path.join(HERE, "shots"); fs.mkdirSync(out, { recursive: true });
const sizes = [[400, 860], [1920, 880], [3440, 1240]];
const b = await Browser.browser();
for (const url of urls){
	const slug = new URL(url).pathname.replace(/^\/|\/$/g, "").replace(/[^\w-]+/g, "-");
	for (const [w, h] of sizes){
		const page = await b.newPage({ viewport: { width: w, height: h } });
		const errs = []; page.on("console", m => m.type() === "error" && errs.push(m.text())); page.on("pageerror", e => errs.push(String(e)));
		await page.goto(url, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
		const m = await page.evaluate(() => {
			const se = document.scrollingElement;
			const over = [...document.querySelectorAll("*")].filter(e => { const s = getComputedStyle(e); return /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 0.5; })
				.map(e => `${e.className?.toString().split(" ")[0] || e.tagName}:${e.scrollHeight - e.clientHeight}`);
			const img = [...document.querySelectorAll(".gx-frame img")].find(i => i.getClientRects().length), r = img?.getBoundingClientRect();
			return { doc: se.scrollHeight - se.clientHeight, over: over.slice(0, 8), img: r && [Math.round(r.width), Math.round(r.height)], natural: img && [img.naturalWidth, img.naturalHeight], rail: document.querySelectorAll(".gx-rail .preview-card, .gx-rail a").length };
		});
		await page.screenshot({ path: path.join(out, `${slug}-${w}-${tag}.png`) });
		console.log(JSON.stringify({ slug, w, h, ...m, errs: errs.slice(0, 3) }));
		await page.close();
	}
}
await Browser.close();
