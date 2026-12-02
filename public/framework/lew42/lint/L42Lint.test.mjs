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
	{ check: "clip", bad: "bad-clip-no-scroll", good: "good-clip-scroll" },         // a nearer auto/scroll ancestor owns the overflow; a farther hidden one is not a real clip
	{ check: "fixed-width-text", bad: "bad-fixed-text", good: "good-fixed-text" },
	{ check: "contrast", bad: "bad-contrast", good: "good-contrast" },
	{ check: "same-on-same", bad: "bad-same", good: "good-same" },
	{ check: "fixed-height", bad: "bad-fixed-height", good: "good-fixed-height" },
	{ check: "raw-color", bad: "bad-raw-color", good: "good-raw-color" },
	{ check: "raw-space", bad: "bad-raw-space", good: "good-raw-space" },
	{ check: "line-length", bad: "bad-line-length", good: "good-line-length" },
	// the hug rule and the ch unit (2026-12-01): P1 triage of the /system/ pages
	{ check: "fixed-width-text", bad: "bad-fixed-hug", good: "good-hug-text" },     // a box as wide as its one line of text has no width of its own
	{ check: "fixed-width-text", bad: "bad-fixed-hug", good: "good-hug-avatar" },   // a small square holding one centred line is a shape
	{ check: "line-length", bad: "bad-line-length", good: "good-line-ch" },         // a column held to 65ch is not over the cap
	{ check: "line-length", bad: "bad-line-length", good: "good-line-code" },        // code is copied, not read: a long monospace line is exempt
	{ check: "same-on-same", bad: "bad-same", good: "good-same-frame" },            // a band directly on a screen frame (the page stand-in) paints the frame's own colour
	{ check: "line-length", bad: "bad-line-length", good: "good-line-ellipsis" },   // a clipped line is as long as the box shows
	{ check: "clip", bad: "bad-ellipsis", good: "good-ellipsis-frame" },          // a Figma-twin frame keeps the design's own truncation
	{ check: "fixed-height", bad: "bad-fixed-height", good: "good-fixed-frame" },  // ...and its own fixed height
	{ check: "same-on-same", bad: "bad-same", good: "good-same-board" },           // ...and its own fill
	{ check: "text-edge", bad: "bad-edge-tight", good: "good-edge-zoomed" },       // zoom < 1 allows one screen pixel of slack; zoom 1 allows none
	// the measured-gap rules (2026-12-01): each good twin is a real /system/ case the checker used to flag
	{ check: "text-edge", bad: "bad-ctl-gap", good: "good-ctl-gap" },          // a control: 4px of measured clear space, not its padding
	{ check: "bg-no-pad", bad: "bad-flush-edge", good: "good-flush-edge" },    // a same-fill box shows no edge
	{ check: "text-edge", bad: "bad-chip", good: "good-chip" },                // a wrapped code chip: sides only, the control floor
	{ check: "bg-no-pad", bad: "bad-bg-no-pad", good: "good-scroller" },       // a side scrolled out of view is not an edge
	{ check: "fixed-width-text", bad: "bad-narrow-text", good: "good-table-cell" }, // a table cell is its column's share, not a narrow box
	{ check: "bg-no-pad", bad: "bad-vscroll", good: "good-vscroll" },         // ...nor is a vertical scroller's bottom with more below
	{ check: "overflow", bad: "bad-overflow", good: "good-input" },            // a text field scrolls its own value
	{ check: "contrast", bad: "bad-contrast", good: "good-logo" },             // a logo mark has no contrast minimum
	{ check: "raw-color", bad: "bad-raw-color", good: "good-mode-color" },     // tokens resolve at the nearest mode box
	{ check: "raw-color", bad: "bad-raw-color", good: "good-blend" },          // a blend layer colours a photo, not the UI
	// the recipes (2026-12-01): two broken layouts that passed with P0 0
	{ check: "clip", bad: "bad-clip-top", good: "good-clip-top" },             // cut off at the top (overflow: clip), not only right/bottom
	{ check: "word-break", bad: "bad-word-break", good: "good-word-break" },   // a word split across lines; short words wrapping is fine
	{ check: "word-break", bad: "bad-word-break", good: "good-word-url" },     // a url may break anywhere
	{ check: "word-break", bad: "bad-number-break", good: "good-word-break" }, // a number split across lines is as broken as a word
	{ check: "text-edge", bad: "bad-text-edge", good: "good-closed-details" }, // text in a closed <details> keeps its boxes in Chrome, but nobody sees it
	// phase 1 (2026-12-01): data-scale is frozen, darken nests at most 3 deep on one opaque floor (law 11)
	{ check: "data-scale", bad: "bad-data-scale", good: "good-data-scale" },
	{ check: "darken-depth", bad: "bad-darken-depth", good: "good-darken-depth" },
];

for (const p of pairs){
	t.ok(fires_on(p.check, p.bad), `${p.check} fires on .${p.bad}`);
	t.ok(!fires_on(p.check, p.good), `${p.check} stays silent on .${p.good}`);
}

t.ok(findings.length > 0, "the fixture produced findings");

// --site: a tiny local server stands in for a real page; one path is swapped from disk, one isn't.
// os.tmpdir(), not a repo folder (css-theme-phase-4): the old `rm` only ran on success, so a
// failing run left `lew42/lint/site-fixture/` behind in the tree.
const http = await import("node:http");
const os = await import("node:os");
const site_dir = fs.mkdtempSync(path.join(os.tmpdir(), "l42lint-site-"));
fs.writeFileSync(path.join(site_dir, "swapped.txt"), "FROM_DISK");
const server = http.createServer((req, res) => {
	if (req.url === "/swapped.txt" || req.url === "/network-only.txt") { res.end("FROM_NETWORK"); return; }
	res.setHeader("content-type", "text/html");
	res.end(`<!doctype html><html><body><script>
		Promise.all([fetch("/swapped.txt").then(r => r.text()), fetch("/network-only.txt").then(r => r.text())])
			.then(([a, b]) => console.warn("site-fixture:" + a + "," + b));
	</script></body></html>`);
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;
const { default: L42Lint } = await import(pathToFileURL(path.join(HERE, "L42Lint.mjs")).href);
const site_results = await L42Lint.run(`http://127.0.0.1:${port}/`, { widths: [500], modes: ["light"], site: site_dir });
server.close();
await Browser.close();
const site_findings = site_results[0].findings;
t.ok(site_findings.some(f => f.msg.includes("site-fixture:FROM_DISK,FROM_NETWORK")),
	"--site swaps a path the dir has (swapped.txt) and falls through to the network for one it doesn't (network-only.txt)");
fs.rmSync(site_dir, { recursive: true, force: true });

t.done();
