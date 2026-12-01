import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

/* NEW REPO (the owner, 2026-12-01: "create a new repo"). One call makes a working Lew42 site:
 *
 *   const r = await new NewRepo({ servex }).create({ name: "garden" });
 *   r.url    // "http://garden.localhost/"   (started, answering)
 *   r.dir    // "C:/Code/lew42/garden"       (a clone, beside the monorepo, so server.js finds ../monorepo)
 *   r.repo   // "https://github.com/lew42/garden"  (private unless private: false)
 *
 * Steps: refuse a bad or taken name (a folder, a Servex project, or a GitHub repo already called that) → GitHub makes
 * lew42/<name> from the template repo lew42/starter → clone it → put the name into its files (package.json, title,
 * readme, page.jsonl), commit and push → servex.add(dir), which gives it a port, <name>.localhost and an item-tool
 * site root → start it and wait for its home page.
 *
 * GitHub is reached through its REST API with the token Git Credential Manager already keeps for github.com (`git
 * credential fill`), because gh is not installed here. That token has the `repo` scope, not `delete_repo`, so this
 * class never deletes anything. `fetch`, `run` (a command) and `token` are options so the test fakes all three.
 * The Servex tool is `new_repo` (Servex.js tools()). Test: NewRepo.test.mjs. Doc: Servex/doc/new-repo.md. */
export default class NewRepo {

	static ORG = "lew42";
	static TEMPLATE = "starter";
	static NAME = /^[a-z][a-z0-9-]{1,38}$/;   // a GitHub name that is also a valid <name>.localhost host
	static API = "https://api.github.com";

	constructor(o = {}){
		Object.assign(this, { org: NewRepo.ORG, template: NewRepo.TEMPLATE, fetch: globalThis.fetch, run: NewRepo.run, wait_ms: 2000, tries: 15 }, o);
		this.root ??= "C:/Code/lew42";
	}

	static run(cmd, args, opts = {}){
		return execFileSync(cmd, args, { encoding: "utf8", windowsHide: true, stdio: ["pipe", "pipe", "pipe"], ...opts });
	}

	// The token Git Credential Manager holds for github.com. Never logged, never returned.
	token(){
		if (this._token) return this._token;
		const out = this.run("git", ["credential", "fill"], { input: "protocol=https\nhost=github.com\n\n" });
		const t = /^password=(.+)$/m.exec(out)?.[1];
		if (!t) throw new Error("No GitHub credential: git credential fill gave no token for github.com. Sign in once with git (a push) or install gh.");
		return this._token = t.trim();
	}

	async api(method, url, body){
		const res = await this.fetch(NewRepo.API + url, { method, body: body && JSON.stringify(body),
			headers: { Authorization: `Bearer ${this.token()}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "servex-new-repo" } });
		const json = await res.json().catch(() => ({}));
		return { status: res.status, json };
	}

	dir(name){ return path.join(this.root, name).split(path.sep).join("/"); }

	// Why a name cannot be used, or null. Every refusal is one plain sentence.
	async refuse(name){
		if (!NewRepo.NAME.test(String(name ?? ""))) return `"${name}" is not a usable name: lowercase letters, digits and dashes, starting with a letter, 2 to 39 long (it becomes ${name}.localhost).`;
		if (fs.existsSync(this.dir(name))) return `${this.dir(name)} already exists; pick another name (nothing was created).`;
		if (this.servex?.project?.(name)) return `Servex already has a project called "${name}" (${name}.localhost); pick another name.`;
		const { status } = await this.api("GET", `/repos/${this.org}/${name}`);
		if (status === 200) return `github.com/${this.org}/${name} already exists; pick another name (nothing was created).`;
		if (status !== 404) return `GitHub answered ${status} when checking ${this.org}/${name}; nothing was created.`;
		return null;
	}

	async create({ name, private: priv = true, description } = {}){
		const why = await this.refuse(name);
		if (why) throw new Error(why);

		const made = await this.api("POST", `/repos/${this.org}/${this.template}/generate`, { owner: this.org, name, private: priv, description: description ?? `${name}.localhost, made from ${this.org}/${this.template}` });
		if (made.status !== 201) throw new Error(`GitHub refused to make ${this.org}/${name} from ${this.template} (${made.status}: ${made.json.message ?? "no message"}).`);

		const dir = this.dir(name);
		await this.clone(made.json.clone_url ?? `https://github.com/${this.org}/${name}.git`, dir);
		this.rename(dir, name);
		this.run("git", ["add", "-A"], { cwd: dir });
		this.run("git", ["commit", "-m", `${name}: named from the ${this.template} template`], { cwd: dir });
		this.run("git", ["push"], { cwd: dir });

		const url = await this.serve(dir, name);
		return { ok: true, name, url, dir, repo: made.json.html_url ?? `https://github.com/${this.org}/${name}`, private: priv,
			next: `An agent works in it with spawn_agent({repo: "${dir}", ...}); its README.md is the first thing it reads.` };
	}

	// GitHub fills a generated repo a moment after answering, so an empty clone is removed and tried again.
	async clone(url, dir){
		for (let i = 0; i < this.tries; i++){
			try { this.run("git", ["clone", url, dir]); } catch {}
			if (fs.existsSync(path.join(dir, "package.json"))) return;
			fs.rmSync(dir, { recursive: true, force: true });   // only the empty clone this call just made
			await new Promise(r => setTimeout(r, this.wait_ms));
		}
		throw new Error(`Cloned ${url} ${this.tries} times and it stayed empty; the repo exists on GitHub, the folder ${dir} does not.`);
	}

	// The template says "starter" where a new repo says its own name.
	rename(dir, name){
		const t = this.template, edit = (file, ...pairs) => {
			const f = path.join(dir, file);
			if (!fs.existsSync(f)) return;
			let s = fs.readFileSync(f, "utf8");
			for (const [a, b] of pairs) s = s.split(a).join(b);
			fs.writeFileSync(f, s);
		};
		const host = [`${t}.localhost`, `${name}.localhost`];
		edit("package.json", [`"name": "${t}"`, `"name": "${name}"`], host);
		edit("public/index.html", [`<title>${t}</title>`, `<title>${name}</title>`]);
		edit("public/page.jsonl", [`"title":"${t}"`, `"title":"${name}"`], host);
		// The readme: every "starter" becomes the name, then the one line saying where it came from is put back.
		const from = `\`${this.org}/${t}\` template`;
		edit("README.md", [t, name], [from.split(t).join(name), from]);
	}

	// Servex learns the project (port, <name>.localhost, the item tool's site root), starts it, and waits for its page.
	async serve(dir, name){
		if (!this.servex) return null;
		const project = this.servex.add(path.resolve(dir));
		if (!project) throw new Error(`Servex did not register ${dir} (a project called "${name}" may already exist).`);
		await this.servex.command(name, "start");
		for (let i = 0; i < this.tries; i++){
			const ok = await this.fetch(`http://127.0.0.1:${project.port}/`).then(r => r.ok, () => false);
			if (ok) return this.servex.url(name).replace(/:80\/$/, "/");   // http://garden.localhost/, as the owner types it
			await new Promise(r => setTimeout(r, this.wait_ms));
		}
		throw new Error(`${name} is cloned and registered, but its server did not answer on :${project.port}; read server_logs({name: "${name}"}).`);
	}
}
