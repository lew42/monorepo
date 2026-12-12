// Interaction test for the viewer: zoom (1 key, dblclick, wheel, drag), drill (n ▸, variant click), Esc up, batches level.
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { default: Browser } = await import(pathToFileURL("C:/Code/lew42/monorepo/Server/Browser.mjs").href);
const b = await Browser.browser();
const page = await b.newPage({ viewport: { width: 1920, height: 880 } });
const errs = []; page.on("pageerror", e => errs.push(String(e))); page.on("console", m => m.type() === "error" && errs.push(m.text()));
await page.goto("http://design.localhost/results/shoulder-mouse/pv4-11/", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
const st = () => page.evaluate(() => {
	const fig = [...document.querySelectorAll(".gx-img")].find(f => f.getClientRects().length), img = fig?.querySelector(".gx-frame img");
	const r = img?.getBoundingClientRect(), se = document.scrollingElement;
	return { path: location.pathname, zoomed: fig?.classList.contains("zoomed"), shown: r && Math.round(r.width), natural: img?.naturalWidth, chip: fig?.querySelector(".gx-zoom")?.textContent,
		rail: [...document.querySelectorAll(".gx-rail-head h2")].find(e => e.getClientRects().length)?.textContent, current: [...document.querySelectorAll(".gx-rail .preview-card.current")].find(e => e.getClientRects().length)?.dataset.id, crumbs: [...document.querySelectorAll(".gx-crumbs")].find(e => e.getClientRects().length)?.textContent, docScroll: se.scrollHeight - se.clientHeight, tf: img?.style.transform };
});
const log = async (what) => console.log(what.padEnd(28), JSON.stringify(await st()));
await log("start");
await page.keyboard.press("1"); await page.waitForTimeout(200); await log("key 1 (actual)");
const box = await page.evaluate(() => { const f = [...document.querySelectorAll(".gx-img")].find(f => f.getClientRects().length).getBoundingClientRect(); return { x: f.x + f.width / 2, y: f.y + f.height / 2 }; });
await page.mouse.move(box.x, box.y); await page.mouse.down(); await page.mouse.move(box.x + 150, box.y + 80, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(100); await log("drag pan");
await page.keyboard.press("Escape"); await page.waitForTimeout(200); await log("Esc (back to fit)");
await page.mouse.move(box.x - 100, box.y - 100); await page.mouse.wheel(0, -400); await page.waitForTimeout(200); await log("wheel in");
await page.mouse.dblclick(box.x, box.y); await page.waitForTimeout(200); await log("dblclick (fit)");
await page.mouse.dblclick(box.x, box.y); await page.waitForTimeout(200); await log("dblclick (actual)");
await page.keyboard.press("0"); await page.waitForTimeout(200);
await page.click(".gx-rail .gx-rail-item:has(.current) .gx-drill:visible"); await page.waitForTimeout(800); await log("drill n ▸ (into PV4-11)");
await page.keyboard.press("Escape"); await page.waitForTimeout(800); await log("Esc (up a level)");
await page.click(".gx-kids .preview-card:visible >> nth=1"); await page.waitForTimeout(800); await log("click a variant");
await page.click(".gx-crumbs a:visible >> nth=1"); await page.waitForTimeout(500); await log("batch crumb (batches)");
await page.screenshot({ path: path.join(HERE, "shots", "batches-level-1920.png") });
await page.click(".gx-rail .preview-card:visible >> nth=0"); await page.waitForTimeout(900); await log("click a batch");
console.log("errors:", errs);
await Browser.close();
