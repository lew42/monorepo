import { chromium } from "file:///C:/Users/mike/AppData/Roaming/npm/node_modules/playwright/index.mjs";
const [,, pair, outdir = "C:/Code/lew42/monorepo/public/framework/ai/sessions/2026/12/04/spawned/mastermind-component-homes/side-by-side/shots"] = process.argv;
const base = "http://monorepo.localhost/framework/ai/sessions/2026/12/04/spawned/mastermind-component-homes/side-by-side/harness.html";
const b = await chromium.launch();
for (const w of [500, 1920]) for (const mode of ["light","dark"]) for (const side of ["old","new"]) {
  const p = await b.newPage({ viewport: { width: w, height: 200 } });
  const errs = []; p.on("pageerror", e => errs.push(String(e))); p.on("console", m => m.type()==="error" && errs.push(m.text()));
  await p.goto(`${base}?pair=${pair}&side=${side}&mode=${mode}`, { waitUntil: "networkidle" });
  await p.waitForSelector("html[data-ready]", { timeout: 8000 }).catch(()=>errs.push("not ready"));
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${outdir}/${pair}-${w}-${mode}-${side}.png`, fullPage: true });
  if (errs.length) console.log(pair, w, mode, side, errs.slice(0,3));
  await p.close();
}
await b.close();
