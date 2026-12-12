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

// fold and pinned (2026-12-04): run alone against the real, un-grown viewport L42Lint.mjs loads the
// page at (1920x880, 3440x1240) — never as part of run(), which only ever sees the grown-to-content
// page. Tested here at the fixture's own 1000x900 viewport instead; the check itself only ever reads
// window.innerWidth/Height, so the exact number doesn't matter, only that it's the real one.
const fold_bad_heading = await page.evaluate(() => new LintChecks().run_fold(document.querySelector(".fold-bad-heading-wrap")));
const fold_good_heading = await page.evaluate(() => new LintChecks().run_fold(document.querySelector(".fold-good-heading-wrap")));
const fold_bad_image = await page.evaluate(() => new LintChecks().run_fold(document.querySelector(".fold-bad-image-wrap")));
const fold_good_image = await page.evaluate(() => new LintChecks().run_fold(document.querySelector(".fold-good-image-wrap")));
const pinned_findings = await page.evaluate(() => new LintChecks().run_pinned());

// pinned + a side column (2026-12-04): a sidebar/drawer next to the scroller, not over it, never
// hid anything by staying still — reviewing worktree/qf-3 found this firing 100+ false P0s per
// real page (every sidebar nav and AI drawer, on every page that has one). A second, isolated page
// because its own scroller (".side-scroller") must win find_scroller() over the fixture page above.
const side_page = await browser.newPage({ viewport: { width: 600, height: 300 } });
await side_page.setContent(`<!doctype html><html><body style="margin:0">
	<div class="side-sidebar" style="position:fixed; left:0; top:0; width:200px; height:300px; background:#333"></div>
	<div class="side-scroller" style="position:absolute; left:220px; top:0; width:300px; height:300px; overflow:auto">
		<div class="side-sticky" style="position:sticky; top:0; height:50px; background:#333">sticky header</div>
		<div style="height:2000px"></div>
	</div>
</body></html>`);
await side_page.addScriptTag({ content: CHECKS_SRC });
const side_pinned = await side_page.evaluate(() => new LintChecks().run_pinned());
await side_page.close();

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
	{ check: "bg-no-pad", bad: "bad-bg-no-pad", good: "good-ellipsis-rail" }, // ellipsis text is measured where it is cut off, not at its hidden end (2026-12-12)
	{ check: "overflow", bad: "bad-overflow", good: "good-grip" },             // an absolute grip reaching past the edge is not a spill (2026-12-12)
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
	// viewport checks (2026-12-04): voids runs as part of the normal run(), like every other check above
	{ check: "voids", bad: "voids-bad", good: "voids-good" },               // a flex column-wrap "masonry" column that falls short
	{ check: "voids", bad: "grid-empty-bad", good: "grid-empty-good" },     // an explicit grid cell nothing was placed in
];

for (const p of pairs){
	t.ok(fires_on(p.check, p.bad), `${p.check} fires on .${p.bad}`);
	t.ok(!fires_on(p.check, p.good), `${p.check} stays silent on .${p.good}`);
}

t.ok(findings.length > 0, "the fixture produced findings");

const fires_in = (arr, check, needle) => arr.some(f => f.check === check && f.selector.includes(needle));

t.ok(fires_in(fold_bad_heading, "fold", "bad-fold-heading"), "fold fires on a heading that straddles the fold line");
t.ok(!fires_in(fold_good_heading, "fold", "good-fold-heading"), "fold stays silent on a heading that ends well above the fold");
t.ok(fires_in(fold_bad_image, "fold", "bad-fold-image"), "fold fires on the largest image when it straddles the fold line");
t.ok(!fires_in(fold_good_image, "fold", "good-fold-image"), "fold stays silent on an image that ends well above the fold");

t.ok(fires_in(pinned_findings, "pinned", "bad-pinned"), "pinned fires on a fixed element with no data-pinned");
t.ok(!fires_in(pinned_findings, "pinned", "good-pinned"), "pinned stays silent on the same fixed behaviour once marked data-pinned");

t.ok(!fires_in(side_pinned, "pinned", "side-sidebar"), "pinned stays silent on a side column that never overlapped the scroller");
t.ok(fires_in(side_pinned, "pinned", "side-sticky"), "pinned still fires on a sticky header that overlaps the scrolled content");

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
