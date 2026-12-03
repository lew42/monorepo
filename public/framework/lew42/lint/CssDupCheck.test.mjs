/* CssDupCheck.test.mjs — core test: tiny CSS strings, no git and no browser (plain string parsing).
 * One exact duplicate, one differs-by-one (at and below the NEAR_DUP_MIN floor), one raw-colour/px rule,
 * one clean rule, the same-file copy-paste probe (review, 2026-12-02), plus the parser's own traps
 * (comments, nesting under @layer/@media, @keyframes skipped, custom properties exempt). */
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
.d { padding: 8px; color: blue; }        /* not a duplicate: distance 2 from .a */
.small-1 { color: red; padding: 4px; }
.small-2 { color: red; padding: 8px; }   /* differs by one value from .small-1, but both under NEAR_DUP_MIN: not reported */
.big-1 { color: red; padding: 4px; margin: 1px; }
.big-2 { color: red; padding: 4px; margin: 2px; }   /* differs by one value from .big-1, both at NEAR_DUP_MIN: reported */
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

t.eq(rules.length, 11, "11 rules found (keyframes' from/to excluded)");
t.ok(!!by(".a") && !!by(".e"), "both top-level and @layer→@media-nested rules are found");

t.eq(CssDupCheck.distance(by(".a").decls, by(".b").decls), 0, ".a and .b are an exact duplicate (order doesn't matter)");
t.eq(CssDupCheck.distance(by(".a").decls, by(".d").decls), 2, ".a and .d differ by two (two changed values)");
t.eq(CssDupCheck.distance(by(".small-1").decls, by(".small-2").decls), 1, ".small-1 and .small-2 differ by one changed value");
t.eq(CssDupCheck.distance(by(".big-1").decls, by(".big-2").decls), 1, ".big-1 and .big-2 differ by one changed value");
t.eq(CssDupCheck.distance(by(".a").decls, by(".e").decls), 0, "a rule nested under @layer + @media is still compared correctly");

const has = (pairs, distance, x, y) => pairs.some(p => p.distance === distance && [p.a.selector, p.b.selector].sort().join() === [x, y].sort().join());
const pairs = CssDupCheck.pairs(rules);
t.ok(has(pairs, 0, ".a", ".b"), "pairs() finds the exact duplicate .a/.b (2 declarations: exact dup counts at any size)");
t.ok(has(pairs, 0, ".a", ".e"), "pairs() finds the nested duplicate .a/.e");
t.ok(!pairs.some(p => [p.a.selector, p.b.selector].includes(".d") && [p.a.selector, p.b.selector].includes(".a")), ".a/.d (distance 2) is not reported");
t.ok(!has(pairs, 1, ".small-1", ".small-2"), "a near-duplicate (distance 1) below NEAR_DUP_MIN (2 declarations) is NOT reported");
t.ok(has(pairs, 1, ".big-1", ".big-2"), "a near-duplicate (distance 1) at NEAR_DUP_MIN (3 declarations) IS reported");

// The review's probe (2026-12-02, finding 1): a rule copy-pasted onto a second one already in the SAME file
// must still be flagged. added_rules() must count signatures as a multiset, not "have I seen this at all" —
// base has .same once; head has it twice (.same unchanged, .copy pasted alongside it) plus one brand-new rule.
const BASE = ".same { color: red; padding: 4px; margin: 1px; }";
const HEAD = BASE + " .copy { color: red; padding: 4px; margin: 1px; } .brand-new { color: blue; padding: 8px; }";
const orig_read = CssDupCheck.read;
CssDupCheck.read = (repo, ref) => ref === "base" ? BASE : HEAD;
const added = CssDupCheck.added_rules("unused", "base", "head", ["probe.css"]);
CssDupCheck.read = orig_read;
t.eq(added.length, 2, "added_rules(): the pasted-again .copy AND the brand-new rule are added — not the unchanged .same");
t.eq([...added].map(r => r.selector).sort().join(","), ".brand-new,.copy", "the two added rules are exactly .copy and .brand-new");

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
