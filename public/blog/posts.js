/**
 * THE MANIFEST — the one place a section or a post's title and description are written.
 *
 * The front, the section index, the rail, the post itself and the static `index.html`
 * `meta.mjs` stamps all read from here, so a card, a page and a social preview can
 * never disagree. A `Post` and a `Section` look THEMSELVES up in it by the directory
 * they were imported from (`under_blog()` below).
 *
 * ⚠ Data only, on purpose: the front must be able to LIST every post without importing
 *   six post modules and running the markdown fetch in each. Same reason the homepage
 *   keeps `sections` as plain objects rather than `children`.
 *
 * ⚠ A post's directory may not exist yet — an entry here is what COMMISSIONS a post.
 *   Every reader of this file treats it as a list of links, so a half-written post is
 *   one card that 404s, never a broken front.
 *
 * THE PICTURE a post unfurls into is `image:`. Two optional neighbours:
 *   `card_image:` — a card-shaped crop, for when `image:` is the wrong SHAPE to unfurl.
 *     A social card is 1.91:1, and a 4:1 screenshot letterboxes inside one to an
 *     illegible strip. `image:` keeps doing its other job — see `lead: true` below.
 *   `alt:` — one line describing the PICTURE, for `og:image:alt`. Defaults to
 *     "Screenshot from “<title>”", which is true of every picture here and useful to
 *     nobody, so a post with a picture worth a sentence writes one.
 *
 * Adding a post:
 *   1. one entry here    2. <section>/<slug>/page.js (two lines)    3. its .md files
 *   4. `node public/blog/meta.mjs --write` to stamp the meta shell, the feed and the
 *      word counts
 */
import words from "./words.js";

// The one absolute origin. Only the static `index.html` files need it (og:url and
// canonical must be absolute); nothing in the app reads it.
export const site = "https://lew42.com";

// The feed's own address, said once — `meta.mjs` writes the file here, every shell's
// autodiscovery `<link>` points at it, and the front's rail links it.
export const feed_url = "/blog/feed.xml";

/* THE SECTIONS — and a post's address is `<section>/<post>/` because of them.
 * A flat `/blog/<post>/` url has no ancestor, so a section could never light up as
 * `in-path` in the rail: the file structure IS the active state (/imagine/blogx). */
export const sections = [
	{
		name: "framework",
		title: "Framework",
		icon: "widgets",
		blurb: "The page system, the views, and the argument for no build step at all.",
	},
	{
		name: "systems",
		title: "Systems",
		icon: "handyman",
		blurb: "The machines built on top of the framework — generators, panels, playgrounds.",
	},
	{
		name: "ai",
		title: "AI",
		icon: "smart_toy",
		blurb: "The task board, the live logs, and how a model gets its hands on a real site.",
	},
];

export const posts = [
	{
		section: "framework",
		name: "hello-lew42",
		title: "Hello, lew42",
		date: "2026-08-30",
		description: "A web framework with no build step, and the site it builds. What a page is, what a view is, and why the whole thing fits in your head.",
		image: "/blog/framework/hello-lew42/no-build.png",
		// ⚠ No NUMBERS in an alt. This picture shows the five counters, and quoting them
		//   here would be a fourth copy that nothing recounts — stale the day core changes.
		alt: "The framework's own docs: a sidebar of pages, five counters for the size of it, and the two-line page.js under them.",

		// The front's lead post. One entry wears it; without it the newest is used.
		featured: true,

		/* ⚠ `parts` BELONGS HERE, not in the post's page.js — and this entry kept it there
		 *   until `meta.mjs` had to count the post's words and found `post.md` missing.
		 *   A page.js can still declare parts (later args win), but node cannot import one
		 *   — it imports `/app.js`, a browser url — so anything the generator needs must
		 *   be in the manifest. The rule the whole file already states, with a second
		 *   reader now depending on it. */
		parts: {
			"no-build": "No build step",
			"pages": "Pages are navigation",
			"open": "Built in the open",
		},
	},

	{
		section: "framework",
		name: "css-sizing-is-weird",
		title: "CSS sizing is weird: three things that cost me hours",
		date: "2026-12-12",
		description: "Percentage padding reads the parent's width, grid and flexbox disagree about whose, and container-type: inline-size can quietly collapse a box to zero. What the specs say, measured in Chrome, and the fixes.",
	},

	{
		section: "framework",
		name: "how-this-blog-works",
		title: "How this blog works",
		date: "2026-08-30",
		description: "A static index.html for the crawlers, the same url booting the app for you, and a reading page that stops wasting an ultrawide.",
		image: "/blog/framework/how-this-blog-works/lead.png",

		/* 3440×820 is the whole point of the picture and the wrong shape for a card, so
		 * the card gets the left third of it — the prose column and the exhibit beside
		 * it, which is the sentence the post is making anyway. */
		card_image: "/blog/framework/how-this-blog-works/card.png",
		alt: "The reading page at 3440px: prose held at its measure on the left, a CSS listing floated into the space beside it.",

		/* `lead: true` — this picture ALSO opens the post, in the exhibit track beside
		 * the title. Opt-in, because every other post's picture is one its own prose
		 * already shows in context, and drawing it again at the top is the same
		 * screenshot twice. See doc/meta-tags.md. */
		lead: true,

		// A MULTI-PART POST: `<file stem>: "<Part title>"`, in reading order.
		// Each part is a real Page at /blog/<section>/<slug>/<stem>/ rendering <stem>.md.
		parts: {
			"meta-tags": "Meta tags that actually work",
			"reading-page": "The un-centered reading page",
		},
	},

	{
		section: "systems",
		name: "layout-generators",
		title: "Generators: layouts and pages",
		date: "2026-08-26",
		description: "Two machines that draw pages — one searches a space of layouts against a rubric, the other redraws every stored seed the moment a rule changes.",
		image: "/blog/systems/layout-generators/space-ruler.png",

		// `space-ruler.png` is 4.45:1 — a card would show a letterboxed strip of it, and
		// cropping it to 1.91:1 would throw away more than half. A centre crop of the
		// wall beside it says the same thing and survives being small.
		card_image: "/blog/systems/layout-generators/card.png",
		alt: "A wall of generated page layouts, each thumbnail stamped with the score the rubric gave it.",
	},

	{
		section: "systems",
		name: "panel-playground",
		title: "Panel and Playground",
		date: "2026-08-22",
		description: "Two wireframing tools with different mechanisms — panel trees you drag, and a canvas where the data is the CSS.",
	},

	{
		section: "ai",
		name: "marketplace-coin",
		title: "The phases of building an online marketplace with its own coin",
		date: "2026-12-12",
		description: "Closed-loop copper coins first, then spend sinks, a platform for builders, and cash-out last. The order that keeps a marketplace currency out of money-transmitter trouble, and why no universal web currency has stuck.",

		// `card.png` is a 1200x628 render of the title over three coins, made for the social card.
		card_image: "/blog/ai/marketplace-coin/card.png",
		alt: "Three coins, copper, silver and gold, above the title of the post.",
	},

	{
		section: "ai",
		name: "aggregator-content",
		title: "Aggregator content: commentary on other creators' clips, plus a lightweight video index",
		date: "2026-11-10",
		description: "Niche round-up videos that are mostly original research and commentary, with short credited clips from other creators, and a metadata index that lets you find the right scene without hosting anyone's video.",
	},

	{
		section: "ai",
		name: "meet-the-right-people",
		title: "Idea: an app for meeting the right people",
		date: "2026-12-02",
		description: "Gatsby-level parties as the way in, a reputation layer at the core, and a proximity mode that lets you wave at a stranger on the train without being creepy.",

		// `card.png` is a 1200x628 centre crop of `subway-ar.jpg`, the picture the post
		// opens with, quantized to stay small. PNG because `meta.mjs` reads its size.
		image: "/blog/ai/meet-the-right-people/card.png",
		alt: "A phone held up on a subway car: one passenger with nothing over him, one outlined as a ghost, one with a small name card, one with a full profile card.",
	},

	{
		section: "ai",
		name: "drone-scans",
		title: "Idea: a fleet of drones that scans a home in minutes",
		date: "2026-10-01",
		description: "Send four small drones with 360° cameras through a house, and come back with a full 3D model: for listings, remodels and planning. The lines-to-3D pipeline is the engine.",
	},

	{
		section: "ai",
		name: "lines-to-3d",
		title: "Idea: from straight lines to 3D",
		date: "2026-10-01",
		description: "Gaussian splats rebuild a scene from blobs. What if we started from lines instead: score how straight every edge is, then fit a 3D model until its render lines up?",
	},

	{
		section: "ai",
		name: "playwright",
		title: "Playwright: a browser you can write to",
		date: "2026-09-08",
		description: "A real browser, driven by a script with nobody watching. What people use it for, the three ways an AI agent gets hands on a page, and where it stops working.",

		/* `card.png` is `demo/01-screenshot-widths-desktop.jpg` cropped to 1200x628 — the
		 * post shows the full jpeg in its own prose, and this is the same picture in the
		 * shape a social card actually is. PNG on purpose: `meta.mjs` reads real pixels out
		 * of a PNG header and nothing else, so a .jpg here would ship no og:image:width. */
		image: "/blog/ai/playwright/card.png",
		alt: "This site’s home page as a headless browser photographed it: the sidebar, the live code demo in the middle, the column of blog cards beside it.",
	},

	{
		section: "ai",
		name: "dashboard",
		title: "The AI dashboard",
		date: "2026-08-19",
		description: "Every task opens an append-only log before its first edit. The board reads those logs live over a socket, and never reloads a page.",
		image: "/blog/ai/dashboard/day-board.png",
		alt: "The day board: one task still running above twenty landed ones, each with its progress bar, its steps and what it cost.",
	},

	{
		section: "ai",
		name: "claude-tooling",
		title: "MCP, Playwright, and skills",
		date: "2026-08-17",
		description: "Three ways to give a model hands on a real website, and the one rule that keeps all three honest.",
		image: "/blog/ai/claude-tooling/board.png",
		alt: "Seven models working the site at once on the task board, each one's task, step and progress written as it goes.",
	},

	{
		section: "framework",
		name: "class-cards",
		title: "Class cards and a header you can steer by",
		date: "2026-10-05",
		description: "A note from the owner: every class gets a card that shows its shape at a glance, and every page header becomes a compact, sticky way to move around the site.",
	},
];

// ── addressing ───────────────────────────────────────────────────────────────
// One address per post, derived — so a url in the rail, on a card and in the
// generated index.html is the same string computed once.
export const slug = post => post.section + "/" + post.name;
export const url = post => "/blog/" + slug(post) + "/";
export const section_url = section => "/blog/" + section.name + "/";

/* A page's own segments under /blog/, from `import.meta` — `["framework"]` for a
 * section, `["framework", "hello-lew42"]` for a post. Both classes look themselves
 * up with it, which is what keeps a page.js down to two lines. */
export function under_blog(meta){
	return new URL(".", meta.url).pathname.split("/").filter(Boolean).slice(1);
}

// ── lookups ──────────────────────────────────────────────────────────────────
// Newest first. Sorted rather than hand-ordered, so appending an entry is enough.
export function listed(){
	return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}

export function of_section(name){ return listed().filter(post => post.section === name); }
export function section(name){ return sections.find(s => s.name === name); }
export function post(path){ return posts.find(p => slug(p) === path); }

/* THE NEXT POST — the reading path, and it is just the archive read downwards. The
 * last one has no next, which is what `Post.next_up()` turns into "back to the blog".
 * ⚠ Derived from `listed()`, so appending an entry re-links the chain and nothing on
 *   an entry says what follows it.
 * ⚠ Matched by SLUG, not by identity: the caller is a `Post`, which was assigned its
 *   entry's fields rather than being one, so `indexOf` would never find it. */
export function next_post(current){
	const all = listed();
	return all[all.findIndex(p => slug(p) === slug(current)) + 1];
}

// ── how long is this ─────────────────────────────────────────────────────────
/* The `.md` files a post RENDERS — one per part, or `post.md`. Said here because two
 * readers need the same list: `Post.read()` fetches them, `meta.mjs` counts them. */
export const md_files = post =>
	post.parts ? Object.keys(post.parts).map(stem => stem + ".md") : ["post.md"];

/* 220 words a minute — the middle of the usual 200–250 for screen prose, nudged down
 * because these posts are half code listings and you do not skim a code block.
 * ⚠ The COUNTS are generated (`words.js`, from `meta.mjs`); only the rate is a
 *   judgement, and it lives here so there is one of it. A post whose .md has not been
 *   counted yet has no entry, and every caller draws nothing rather than "0 min". */
export const WPM = 220;

export const minutes = post => {
	const count = words[slug(post)];
	return count ? Math.max(1, Math.round(count / WPM)) : 0;
};

export const reading = post => { const m = minutes(post); return m ? m + " min read" : ""; };

/* The front's lead post, and everything else in date order beside it.
 * ⚠ `featured`, not `lead` — `lead: true` on an entry means something ELSE (draw the
 *   picture at the top of the post), and one word for two things is how a boolean
 *   ends up shadowing a method. */
export function featured(){ return posts.find(p => p.featured) ?? listed()[0]; }
export function rest(){ return listed().filter(p => p !== featured()); }

// ── the social card ──────────────────────────────────────────────────────────
/* What a link unfurls into. `card_image` overrides `image` for ONE reason — shape.
 * ⚠ `card_image`, not `card`: a Page already reads `this.card` as the CSS class for
 *   its preview card (`Page.nav()`), and every field here is assigned onto the Post,
 *   so `card:` would put an image path in a class attribute. */
export const card_image = post => post && (post.card_image ?? post.image);
export const card_alt = post => post && (post.alt ?? `Screenshot from “${post.title}”`);

/* The front and the three section indexes have no picture of their own, so each
 * BORROWS a post's: the front the featured post's, a section its newest. Derived
 * rather than named, so there is still exactly one copy of every path and a new post
 * refreshes the card its section unfurls into. `meta.mjs` stamps the result — and
 * reports the shells as stale until it is re-run, which is where you find out. */
export const card_post = name => name ? of_section(name)[0] : featured();

// "2026-08-30" -> "30 Aug 2026". A date is a string here, never a Date: `new
// Date("2026-08-30")` is UTC midnight, which is the day BEFORE in every American
// timezone, and the byline would be off by one for half the world.
export function dated(date){
	const [y, m, d] = date.split("-");
	return `${+d} ${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[+m - 1]} ${y}`;
}

export default posts;
