/**
 * Runs `sdxc-stories diff` as a person does, in an app whose last commit is the other version: it
 * tells apart what changed, came and went, holds the clock still, and leaves the repository clean.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";
import { describe, expect, test } from "vitest";

import type { DiffReport } from "./server/diff.js";

import { APP_FILES, writeApp } from "./app.cases.js";

/** An app with a story per way of changing, and a generated file Git ignores. */
const VERSIONED_FILES = {
	...APP_FILES,
	".gitignore": "generated.ts\nshots",
	"generated.ts": `export let WORDS = "Generated words";`,
	"views/time.stories.tsx": `
		import { WORDS } from "../generated";
		export let skipDiff = ["random"];
		export default {
			now: () => <p>{WORDS} {Date.now()} {new Date().toISOString()}</p>,
			random: () => <p>{Math.random()}</p>,
		};
	`,
	"views/old.stories.tsx": `export default { gone: () => <p>Gone</p> };`,
};

/**
 * Playwright's Chromium when that file is installed. CI installs the headless shell, and
 * naming a missing path stops Bun from finding the Chrome already on the machine.
 */
function chromePath(): string | undefined {
	let path = chromium.executablePath();
	return existsSync(path) ? path : undefined;
}

/** Runs a program in `cwd` to its end. */
function run(cwd: string, command: string, ...args: string[]) {
	let chrome = chromePath();
	let env = chrome === undefined ? { ...process.env } : { ...process.env, BUN_CHROME_PATH: chrome };
	let { status, stdout, stderr } = spawnSync(command, args, { cwd, env, encoding: "utf8" });
	return { code: status, stdout, stderr };
}

/** Runs `sdxc-stories diff` in `root`. */
function diff(root: string, ...args: string[]) {
	return run(root, "bun", join(import.meta.dirname, "cli.ts"), "diff", ...args);
}

/** Writes an app and commits it, with its installed packages since it has no lockfile. */
function writeRepository(): string {
	let root = writeApp(VERSIONED_FILES);
	run(root, "git", "init", "--quiet");
	commitAll(root);
	return root;
}

/** Commits every file of a repository. */
function commitAll(root: string) {
	let author = ["-c", "user.name=Ada", "-c", "user.email=ada@example.com"];
	run(root, "git", "add", "--all");
	let committed = run(root, "git", ...author, "commit", "--quiet", "--message", "Version");
	expect(committed.code).toBe(0);
}

describe("diff", { timeout: 120_000 }, () => {
	test("keeps the pictures of what changed, and names what came and went", () => {
		let root = writeRepository();
		writeFileSync(join(root, "views/counter.css"), "button { color: teal }");
		writeFileSync(
			join(root, "views/new.stories.tsx"),
			"export default { added: () => <p>New</p> };",
		);
		rmSync(join(root, "views/old.stories.tsx"));

		let compared = diff(root, "HEAD", "--json", "--out", "shots", "--width", "320");
		expect(compared).toMatchObject({ code: 0, stderr: "" });
		let report: DiffReport = JSON.parse(compared.stdout);
		expect(report).toMatchObject({
			added: ["views/new/added"],
			removed: ["views/old/gone"],
			skipped: ["views/time/random"],
			same: 6,
			failures: [],
			baseFailures: [],
			page: "shots/index.html",
		});
		expect(report.changed.map(({ story, before, after }) => ({ story, before, after }))).toEqual(
			["zero", "many"].map((name) => ({
				story: `views/counter/${name}`,
				before: `shots/before/views/counter/${name}-320-light.png`,
				after: `shots/after/views/counter/${name}-320-light.png`,
			})),
		);
		for (let { before, after, pixels, box } of report.changed) {
			expect(readFileSync(join(root, before)).equals(readFileSync(join(root, after)))).toBe(false);
			expect(pixels).toBeGreaterThan(0);
			expect(box.height).toBeLessThan(40);
		}
		expect(existsSync(join(root, "shots/after/views/page/whole-320-light.png"))).toBe(false);
		expect(readFileSync(join(root, "shots/index.html"), "utf8")).toContain("2 changed, 6 the same");
		expect(run(root, "git", "worktree", "list").stdout.trim().split("\n")).toHaveLength(1);
	});

	test("sees a change that reaches every story through the config", () => {
		let root = writeRepository();
		writeFileSync(join(root, "app.css"), "#layout { padding: 90px }");
		let compared = diff(root, "HEAD", "views/counter", "views/page/whole", "--json");
		let { changed, same }: DiffReport = JSON.parse(compared.stdout);
		expect(changed.map((change) => change.story)).toEqual([
			"views/counter/zero",
			"views/counter/many",
		]);
		expect(same).toBe(1);
	});

	test("sees a change in what a frame shows", () => {
		let root = writeRepository();
		let path = join(root, "views/late.stories.tsx");
		let story = (text: string) => `
			import { Frame } from "@remix-run/component";
			export let frames = { "/late": () => <h1>${text}</h1> };
			export default { late: () => <Frame src="/late" fallback={<p>Loading</p>} /> };
		`;
		writeFileSync(path, story("First"));
		commitAll(root);
		expect(diff(root, "HEAD", "views/late").stdout).toContain("0 changed, 1 the same");
		writeFileSync(path, story("Second"));
		expect(diff(root, "HEAD", "views/late").stdout).toContain("1 changed, 0 the same");
	});

	test("compares only the stories it is given, and exits 1 when one stopped rendering", () => {
		let root = writeRepository();
		writeFileSync(
			join(root, "views/time.stories.tsx"),
			`export default { now: () => { throw new Error("No clock"); } };`,
		);
		let compared = diff(root, "HEAD", "views/time/now", "views/page");
		expect(compared.code).toBe(1);
		expect(compared.stdout).toContain("No clock");
		expect(compared.stdout).toContain("0 changed, 2 the same as HEAD at ");
		expect(compared.stdout).not.toContain("Gone");
	});

	test("exits 2 on a version that does not exist, or outside a repository", () => {
		expect(diff(writeRepository(), "nowhere")).toMatchObject({
			code: 2,
			stderr: expect.stringContaining('"nowhere" is not a branch, a tag or a commit'),
		});
		expect(diff(writeApp(APP_FILES), "main")).toMatchObject({
			code: 2,
			stderr: expect.stringContaining("Git repository"),
		});
	});
});
