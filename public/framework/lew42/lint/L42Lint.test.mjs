/* L42Lint.test.mjs — core test: one fixture page, one deliberate violation per check and a clean
 * twin of each; each check must fire on the bad element and stay silent on the good one. */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import Test from "../../core/Test/Test.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { default: Browser } = await import(pathToFileURL(path.join(HERE, "..", "..", "..", "..", "Server", "Browser.mjs")).href);
const fs = await import("node:fs");
const CHECKS_SRC = fs.readFileSync(path.join(HERE, "LintChecks.js"), "utf8");

const t = new Test("L42Lint: LintChecks fires on the bad fixture element, not the good twin");

const browser = await Browser.browser();
const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
await page.goto(pathToFileURL(path.join(HERE, "fixture.html")).href);
await page.addScriptTag({ content: CHECKS_SRC });
const findings = await page.evaluate(() => new LintChecks().run());
await page.close();
await Browser.close();

const fires_on = (check, needle) => findings.some(f => f.check === check && f.selector.includes(needle));

const pairs = [
	{ check: "text-edge", bad: "bad-text-edge", good: "good-text-edge" },
	{ check: "bg-no-pad", bad: "bad-bg-no-pad", good: "good-text-edge" },
	{ check: "pad-no-bg", bad: "bad-wrap", good: "good-wrap" },
	{ check: "double-pad", bad: "bad-double-inner", good: "good-double-inner" },
	{ check: "overflow", bad: "bad-overflow", good: "good-overflow" },
	{ check: "clip", bad: "bad-clip-inner", good: "good-clip-outer" },
	{ check: "fixed-width-text", bad: "bad-fixed-text", good: "good-fixed-text" },
	{ check: "contrast", bad: "bad-contrast", good: "good-contrast" },
	{ check: "same-on-same", bad: "bad-same", good: "good-same" },
	{ check: "fixed-height", bad: "bad-fixed-height", good: "good-fixed-height" },
	{ check: "raw-color", bad: "bad-raw-color", good: "good-raw-color" },
	{ check: "raw-space", bad: "bad-raw-space", good: "good-raw-space" },
	{ check: "line-length", bad: "bad-line-length", good: "good-line-length" },
];

for (const p of pairs){
	t.ok(fires_on(p.check, p.bad), `${p.check} fires on .${p.bad}`);
	t.ok(!fires_on(p.check, p.good), `${p.check} stays silent on .${p.good}`);
}

t.ok(findings.length > 0, "the fixture produced findings");
t.done();
