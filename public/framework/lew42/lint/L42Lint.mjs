/* L42Lint.mjs — class L42Lint: runs LintChecks.js against a live URL at several widths and
 * colour modes, headless, and writes a JSON report plus an outlined screenshot per combination.
 *
 * Browser: Server/Browser.mjs (never a raw Playwright launch; never the owner's own tabs).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHECKS_SRC = fs.readFileSync(path.join(HERE, "LintChecks.js"), "utf8");

export default class L42Lint {
	/** @param {string} url
	 * @param {{widths?:number[], modes?:string[], out?:string, framework?:string}} opts
	 * @returns {Promise<Array>} one result per width x mode
	 */
	static async run(url, opts = {}){
		const widths = opts.widths ?? [500, 1000, 1920, 3440];
		const modes = opts.modes ?? ["light", "dark"];
		const out = opts.out ?? null;
		if (out) fs.mkdirSync(out, { recursive: true });
		const { default: Browser } = await import(pathToFileURL(path.join(HERE, "..", "..", "..", "..", "Server", "Browser.mjs")).href);
		const browser = await Browser.browser();
		const results = [];
		for (const width of widths){
			for (const mode of modes){
				const page = await browser.newPage({ viewport: { width, height: 1000 } });
				if (opts.framework){
					await page.route("**/framework/**", async route => {
						const u = new URL(route.request().url());
						const rel = u.pathname.replace(/^.*\/framework\//, "framework/");
						const file = path.join(opts.framework, rel);
						if (fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({ path: file });
						return route.continue();
					});
				}
				let result;
				try {
					const full = mode === "dark" && !/[?&]mode=/.test(url) ? url + (url.includes("?") ? "&" : "?") + "mode=dark" : url;
					await page.goto(full, { waitUntil: "networkidle", timeout: 30000 });
					await page.waitForTimeout(400);
					await page.addScriptTag({ content: CHECKS_SRC });
					const findings = await page.evaluate(() => new LintChecks().run());
					const count = { P0: findings.filter(f => f.level === "P0").length, P1: findings.filter(f => f.level === "P1").length };
					let shot = null;
					if (out){
						await this.outline(page, findings);
						const slug = this.slug(url);
						shot = path.join(out, `${slug}-${width}-${mode}.png`);
						await page.screenshot({ path: shot, fullPage: true });
						await this.unoutline(page);
						fs.writeFileSync(path.join(out, `${slug}-${width}-${mode}.json`), JSON.stringify({ url, width, mode, count, findings }, null, 2));
					}
					result = { url, width, mode, count, findings, shot };
				} catch (e){
					result = { url, width, mode, count: { P0: 0, P1: 0 }, findings: [], shot: null, error: e.message.split("\n")[0] };
				}
				await page.close();
				results.push(result);
			}
		}
		return results;
	}

	static slug(url){
		return url.replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "page";
	}

	static async outline(page, findings){
		await page.evaluate(fs => {
			const box = document.createElement("div");
			box.id = "__l42lint_overlay";
			box.style.cssText = "position:absolute;top:0;left:0;z-index:2147483647;pointer-events:none;";
			document.body.appendChild(box);
			fs.forEach((f, i) => {
				const o = document.createElement("div");
				o.style.cssText = `position:absolute;left:${f.rect.x + scrollX}px;top:${f.rect.y + scrollY}px;width:${f.rect.w}px;height:${f.rect.h}px;outline:2px solid magenta;box-sizing:border-box;`;
				const n = document.createElement("div");
				n.textContent = String(i + 1);
				n.style.cssText = "position:absolute;left:-2px;top:-18px;background:magenta;color:#fff;font:11px/16px sans-serif;padding:0 4px;border-radius:2px;";
				o.appendChild(n);
				box.appendChild(o);
			});
		}, findings);
	}

	static async unoutline(page){
		await page.evaluate(() => document.getElementById("__l42lint_overlay")?.remove());
	}
}
