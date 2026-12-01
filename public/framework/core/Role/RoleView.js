import { div, span, a, small } from "../App/App.js";
import AISession from "../../ai/AISession/AISession.js";

/* Draws one Role: its properties, and the agents now in it. Used by the roles page and by a session's page. */
export default class RoleView {
	static FIELDS = [
		["tier", r => r.tier], ["model", r => r.model], ["effort", r => r.effort], ["permission", r => r.permission_mode],
		["readme", r => r.readme], ["skills", r => r.skills.join(", ")], ["id prefix", r => r.prefix],
		["alias", r => [].concat(r.alias ?? []).join(", ")],
		["compact after", r => r.compact_after === null ? "never" : r.compact_after ? `${r.compact_after.tokens / 1000}k tokens (sleep ${r.compact_after.sleep / 1000}k)` : ""],
		["singleton", r => r.singleton ? "yes: one id" : ""],
		["renew", r => r.renew ? `after ${r.renew.hours} h or ${r.renew.tokens / 1000}k tokens` : ""],
		["retired", r => r.retired ? `replaced by ${r.retired}` : ""],
	];

	static usd = n => typeof n === "number" ? "$" + n.toFixed(2) : "—";

	/** The exact file(s) whose text becomes this role's system prompt (Servex/agents/roles.js: `readme: "<name>"` reads
	 *  `Servex/agents/roles/<name>.md`, `skill: "<name>"` reads `.claude/skills/<name>/SKILL.md`) — not fetchable from the
	 *  browser (outside `public/`), so shown as a path to open in the editor, not a link. `path` adds a mastermind's own
	 *  folder readme chain + mastermind.md (Spawned at a path, roles/mastermind.md). */
	static sources(role, path){
		const out = [];
		if (role.readme) out.push(`Servex/agents/roles/${role.readme}.md`);
		for (const s of role.skills ?? []) out.push(`.claude/skills/${s}/SKILL.md`);
		if (path) out.push(`${String(path).replace(/\/?$/, "")}/readme.md (and its chain up to the repo root)`, `${String(path).replace(/\/?$/, "")}/mastermind.md (if it exists)`);
		return out;
	}

	/** The role's name over a grid of its properties (empty ones left out), then its live agents. `agents` may be omitted.
	 *  `defaults` titles the card "Role: <name> (its defaults)", for a session page; `this_session` adds a row under effort with the session's own model and effort. */
	static draw(role, agents, { link = true, defaults = false, this_session = "", path = "" } = {}){
		div.c("surface pad role-card", () => {
			div.c("flex gap-50 wrap v-center", () => {
				if (link) a.c("h4", defaults ? `Role: ${role.name} (its defaults)` : role.name).attr("href", `/framework/servex/roles/#${role.name}`);
				else span.c("h4", role.name);
				if (role.is_retired) small.c("muted", "retired");
			});
			div.c("role-props").style({ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "0.25em 1em" }).append(() => {
				for (const [label, get] of RoleView.FIELDS){
					const v = get(role);
					if (!v) continue;
					small.c("muted", label);
					span(String(v));
					if (label === "effort" && this_session){ small.c("muted", "this session"); span(this_session); }
				}
			});
			const sources = RoleView.sources(role, path);
			if (sources.length) div.c("role-sources flow").style({ gap: "0.15em" }).append(() => {
				small.c("muted", "Prompt source (the exact files this role's system prompt is built from; open in the editor — not fetchable from the browser):");
				for (const s of sources) div(() => small(s).style({ fontFamily: "monospace" }));
			});
			if (agents) RoleView.instances(role, agents);
		}).attr("id", role.name).style({ display: "grid", gap: "0.75em" });
	}

	/** The parts of an agent's model and effort that differ from the role's defaults ("claude-opus-5-5 · xhigh"); "" when it matches. */
	static differs(role, ag){
		const parts = [];
		if (ag.model && ag.model !== role.model) parts.push(ag.model);
		if (ag.effort && ag.effort !== role.effort && !String(ag.model).includes(ag.effort)) parts.push(ag.effort);
		return parts.join(" · ");
	}

	static instances(role, agents){
		const live = role.instances(agents);
		div.c("role-live").style({ display: "grid", gap: "0.25em" }).append(() => {
			small.c("muted", live.length ? `Live now (${live.length}):` : "No agents in this role right now.");
			for (const ag of live) div.c("flex gap-50 wrap", () => {
				a.c("", ag.id).attr("href", AISession.page_url(ag.session_id ?? ag.id, `/framework/ai/sessions/${ag.session_id ?? ag.id}/`));
				small.c("muted", [ag.state ?? "?", RoleView.differs(role, ag), RoleView.usd(ag.cost)].filter(Boolean).join(" · "));
			});
		});
	}
}
