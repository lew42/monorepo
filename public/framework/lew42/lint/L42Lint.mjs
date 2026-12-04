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
	 * @param {{widths?:number[], modes?:string[], out?:string, framework?:string, site?:string, overrides?:Object}} opts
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
				// Law 9 (above the fold): 1920x880 and 3440x1240 are the real viewport a reader sees before
				// scrolling, the same two sizes `design/tools/viewshots.mjs` shoots — every other width keeps
				// the plain 1000px working height it always had.
				const foldHeight = width === 1920 ? 880 : width === 3440 ? 1240 : 1000;
				// colorScheme too, not only ?mode=dark: a site whose mode follows the OS (monorepo mode.js "auto")
				// ignores the param, so its "dark" runs were light and a dark-only break passed (2026-12-02).
				const page = await browser.newPage({ viewport: { width, height: foldHeight }, colorScheme: mode === "dark" ? "dark" : "light" });
				if (opts.overrides){   // {"/url/path.css": {body, type} | null}: serve one version of these files (null = 404); LintGate's base vs head
					await page.route(u => Object.hasOwn(opts.overrides, new URL(u).pathname), async route => {
						const hit = opts.overrides[new URL(route.request().url()).pathname];
						return hit ? route.fulfill({ status: 200, body: hit.body, contentType: hit.type }) : route.fulfill({ status: 404, body: "" });
					});
				}
				if (opts.framework){
					await page.route("**/framework/**", async route => {
						const u = new URL(route.request().url());
						// opts.framework IS the framework folder itself (readme.md: "serve every /framework/*
						// request from this directory"); joining it to a path that re-adds "framework/" doubled
						// the segment, so every lookup 404'd and silently fell through to the live network
						// (2026-12-01: every --framework run this session was actually testing stale CSS).
						const rel = u.pathname.replace(/^.*\/framework\//, "");
						const file = path.join(opts.framework, rel);
						if (fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({ path: file });
						return route.continue();
					});
				}
				// --site <dir>: a worktree's whole public/, any same-origin path (not just /framework/**) -- so a page
				// can be linted against ANOTHER repo's checkout (css-theme-phases: the design worktree's own pages,
				// with --framework pointing at the monorepo's framework at the same time). Falls through to the real
				// network when the file isn't there, so the page's live API routes keep working.
				if (opts.site){
					await page.route(u => {
						const p = new URL(u).pathname;
						if (opts.framework && /\/framework\//.test(p)) return false;   // the --framework route owns these
						if (opts.overrides && Object.hasOwn(opts.overrides, p)) return false;   // LintGate's base/head swap owns these
						return true;
					}, async route => {
						const u = new URL(route.request().url());
						const file = path.join(opts.site, u.pathname.replace(/^\//, ""));
						if (fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({ path: file });
						return route.continue();
					});
				}
				// The console is part of the page (2026-12-01): a part refused by its list ("settings" is a reserved name) drew
				// nothing and only warned, so the page linted P0 0 with its whole content missing. An uncaught error is P0;
				// a console error or warning is P1, listed so a run shows it.
				const said = [];
				page.on("pageerror", e => said.push({ level: "P0", msg: `uncaught error: ${e.message.split("\n")[0]}` }));
				page.on("console", m => { if (m.type() === "error" || m.type() === "warning") said.push({ level: "P1", msg: `console ${m.type()}: ${m.text().split("\n")[0]}` }); });
				let result;
				try {
					const full = mode === "dark" && !/[?&]mode=/.test(url) ? url + (url.includes("?") ? "&" : "?") + "mode=dark" : url;
					await page.goto(full, { waitUntil: "networkidle", timeout: 30000 });
					await page.addStyleTag({ content: "*, *::before, *::after { animation: none !important; transition: none !important; }" });
					await page.waitForTimeout(400);
					await this.wait_fonts_and_images(page);
					// Inject once, here: fold/pinned read the real, un-grown viewport below, and the main
					// run() reuses the same already-loaded class after grow_to_content resizes it.
					await page.addScriptTag({ content: CHECKS_SRC });
					const slug = this.slug(url);
					let viewportFindings = [];
					// Law 9 (above the fold): only at the two sizes that mean anything (1920x880, 3440x1240) —
					// `design/tools/viewshots.mjs`'s own two sizes — never the plain-width runs.
					if (width === 1920 || width === 3440){
						if (out) await page.screenshot({ path: path.join(out, `${slug}-${width}-${mode}-top.png`) });
						const foldFindings = await page.evaluate(() => new LintChecks().run_fold());
						const pinnedFindings = await page.evaluate(() => new LintChecks().run_pinned());
						viewportFindings = [...foldFindings, ...pinnedFindings];
						if (out){
							await page.evaluate(() => {
								const lc = new LintChecks(), s = lc.find_scroller();
								if (s){ window.__lint_scroll_restore = s.scrollTop; s.scrollTop += Math.min(600, Math.max(0, s.scrollHeight - s.clientHeight)); }
							});
							await page.screenshot({ path: path.join(out, `${slug}-${width}-${mode}-scrolled.png`) });
							await page.evaluate(() => {
								const lc = new LintChecks(), s = lc.find_scroller();
								if (s && window.__lint_scroll_restore !== undefined) s.scrollTop = window.__lint_scroll_restore;
							});
						}
					}
					await this.grow_to_content(page, width);
					const findings = await page.evaluate(() => new LintChecks().run());
					findings.push(...viewportFindings);
					for (const s of said) findings.push({ check: "console", law: null, level: s.level, selector: "(console)", rect: { x: 0, y: 0, w: 0, h: 0 }, msg: s.msg, value: null });
					const count = { P0: findings.filter(f => f.level === "P0").length, P1: findings.filter(f => f.level === "P1").length };
					let shot = null;
					if (out){
						await this.outline(page, findings);
						shot = path.join(out, `${slug}-${width}-${mode}.png`);
						await page.screenshot({ path: shot });   // the viewport was already grown to the content: not fullPage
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

	static async wait_fonts_and_images(page){
		await page.evaluate(() => Promise.race([
			document.fonts ? document.fonts.ready : Promise.resolve(),
			new Promise(r => setTimeout(r, 2000)),   // never let a stalled @font-face hang the whole run
		])).catch(() => {});
		await page.evaluate(() => Promise.race([
			Promise.all([...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; }))),
			new Promise(r => setTimeout(r, 2000)),
		])).catch(() => {});
	}

	/* This app's own outer box is one window tall with an inner scroller (`.pages`), so a
	 * `fullPage` screenshot (or any check that reads `document.documentElement.scrollHeight`)
	 * stops at the window's height: the rest of the page measures and shoots as blank space,
	 * same bug `design/tools/system-shots.mjs` already works around. Measure every `.pages`
	 * descendant's real bottom and grow the viewport to fit it, so everything below renders. A
	 * page with no `.pages` wrapper (outside this app) just keeps its own natural height. */
	static async grow_to_content(page, width){
		const h = await page.evaluate(() => {
			const els = [...document.querySelectorAll(".pages *")];
			if (!els.length) return document.documentElement.scrollHeight;
			return Math.ceil(Math.max(...els.map(e => e.getBoundingClientRect().bottom + scrollY), 900)) + 40;
		});
		await page.setViewportSize({ width, height: Math.min(h, 16000) });
		await page.waitForTimeout(300);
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
