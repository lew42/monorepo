/* CssDupCheck.test.mjs — core test: tiny CSS strings, no git and no browser (plain string parsing).
 * One exact duplicate, one differs-by-one, one raw-colour/px rule, one clean rule, plus the parser's
 * own traps (comments, nesting under @layer/@media, @keyframes skipped, custom properties exempt). */
import path from "node:path";
import { fileURLToPath } from "node:url";
import Test from "../../core/Test/Test.js";
import CssDupCheck from "./CssDupCheck.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const t = new Test("CssDupCheck: parses CSS source and finds duplicate rules + raw values");

const FIXTURE = `
/* a comment with a { brace } that must not confuse the parser */
.a { color: red; padding: 4px; }
.b { padding: 4px; color: red; }         /* exact duplicate of .a, declaration order swapped */
.c { padding: 4px; color: red; margin: 1px; }   /* differs by one: adds margin */
.d { padding: 8px; color: blue; }        /* not a duplicate */
@layer site {
	@media (min-width: 600px) {
		.e { color: red; padding: 4px; }   /* nested through @layer + @media: still a duplicate of .a */
	}
}
@keyframes spin { from { transform: rotate(0px); } to { transform: rotate(360px); } }   /* skipped: not component rules */
.raw { background: #ff0000; border: 1px solid blue; }
.token { --gap: 12px; color: var(--ink); }   /* a local custom property is not a raw value */
.clean { color: var(--ink); padding: var(--l42-s); }
`;

const rules = CssDupCheck.parse(FIXTURE, "fixture.css");
const by = sel => rules.find(r => r.selector === sel);

t.eq(rules.length, 8, "8 rules found (keyframes' from/to excluded)");
t.ok(!!by(".a") && !!by(".e"), "both top-level and @layer→@media-nested rules are found");

t.eq(CssDupCheck.distance(by(".a").decls, by(".b").decls), 0, ".a and .b are an exact duplicate (order doesn't matter)");
t.eq(CssDupCheck.distance(by(".a").decls, by(".c").decls), 1, ".a and .c differ by one added declaration");
t.eq(CssDupCheck.distance(by(".a").decls, by(".d").decls), 2, ".a and .d differ by two (two changed values)");
t.eq(CssDupCheck.distance(by(".a").decls, by(".e").decls), 0, "a rule nested under @layer + @media is still compared correctly");

const pairs = CssDupCheck.pairs(rules);
t.ok(pairs.some(p => p.distance === 0 && [p.a.selector, p.b.selector].sort().join() === ".a,.b"), "pairs() finds the exact duplicate .a/.b");
t.ok(pairs.some(p => p.distance === 0 && [p.a.selector, p.b.selector].sort().join() === ".a,.e"), "pairs() finds the nested duplicate .a/.e");
t.ok(pairs.some(p => p.distance === 1 && [p.a.selector, p.b.selector].sort().join() === ".a,.c"), "pairs() finds the differs-by-one .a/.c");
t.ok(!pairs.some(p => [p.a.selector, p.b.selector].includes(".d") && [p.a.selector, p.b.selector].includes(".a")), ".a/.d (distance 2) is not reported");

const raw = CssDupCheck.raw_values_in(rules);
t.ok(raw.some(f => f.selector === ".raw" && f.prop === "background" && f.matches.includes("#ff0000")), "raw-value: a hex colour is flagged");
t.ok(raw.some(f => f.selector === ".raw" && f.prop === "border" && f.matches.includes("blue")), "raw-value: a named colour is flagged");
t.ok(raw.some(f => f.selector === ".raw" && f.matches.includes("1px")), "raw-value: a raw px size is flagged");
t.ok(!raw.some(f => f.selector === ".token"), "raw-value: a local --custom-property declaration is exempt, even though it holds 12px");
t.ok(!raw.some(f => f.selector === ".clean"), "raw-value: a clean rule using only var(--…) tokens is silent");

// CssDupCheck.read(repo, ref, file) is the only part not exercised above (git show / fs.readFileSync): prove its
// disk branch (ref = null, the one --census uses) reads a real file, against this test file's own text.
t.ok(CssDupCheck.read(HERE, null, "CssDupCheck.test.mjs").includes("CssDupCheck.test.mjs"), "read() with ref=null reads straight off disk");

t.done();
