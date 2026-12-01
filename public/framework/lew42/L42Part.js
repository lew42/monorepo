import L42 from "./L42.js";

/* A page.jsonl line draws Lew42 v3 components with no code of its own:
 *   {"content":{"add":{"id":"x","type":"part-view","class":"/framework/lew42/L42Part.js","data":{"node":{"is":"card","title":"Hi"}}}}}
 * `data.node` is one node or a list; `data.scale` / `data.mode` set the modes (scale defaults to auto: it follows the window).
 * `?mode=dark` (or `?scale=mobile`) on the page url flips every part on the page that did not set its own, for review shots.
 * Called by Jsonl.draw_module as fn(page, box, data), inside the part's own box. */
export default function L42Part(page, $box, data = {}){
	const q = new URLSearchParams(location.search);
	$box.append(() => L42.scope({
		scale: data.scale ?? q.get("scale") ?? "auto",
		mode: data.mode ?? q.get("mode") ?? undefined,
		children: data.node ?? data.nodes,
	}));
}
