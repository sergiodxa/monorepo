/**
 * Tests `sdxc-stories` as a person meets it: the check over real apps on disk, run by Bun, and
 * what each command says when Bun is missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import { APP_FILES, BROKEN_FILES, writeApp } from "./app.cases.js";
import { cli } from "./cli.js";

/** Runs the program in `cwd`, as its own process because Bun loads the stories. */
function run(cwd: string, ...args: string[]) {
	let entry = join(import.meta.dirname, "cli.ts");
	let { status, stdout, stderr } = spawnSync("bun", [entry, ...args], { cwd, encoding: "utf8" });
	return { code: status, stdout, stderr };
}

describe("check", () => {
	test("passes when every story renders", () => {
		let checked = run(writeApp(APP_FILES), "check");
		expect(checked).toEqual({ code: 0, stdout: "✓ 7 stories in 3 files rendered.\n", stderr: "" });
	});

	test("lists a file that does not load once, and each story that throws", () => {
		let checked = run(writeApp({ ...APP_FILES, ...BROKEN_FILES }), "check", "--json");
		let report = JSON.parse(checked.stdout);
		expect(checked.code).toBe(1);
		expect(report).toMatchObject({ files: 5, stories: 9 });
		expect(report.failures).toEqual([
			{ file: "views/missing.stories.tsx", message: expect.stringContaining("./gone") },
			{ file: "views/throws.stories.tsx", story: "bad", message: "No invoices given" },
		]);
	});

	test("fails a story whose island does not compile for the browser", () => {
		let root = writeApp({
			...APP_FILES,
			"views/broken.tsx": `
				import { clientEntry } from "@remix-run/component";
				export let Broken = clientEntry(import.meta.url, function Broken() {
					return () => <button onClick={async () => { await import("./nowhere"); }}>x</button>;
				});
			`,
			"views/broken.stories.tsx": `
				import { Broken } from "./broken";
				export default { island: () => <Broken /> };
			`,
		});
		let checked = run(root, "check");
		expect(checked.code).toBe(1);
		expect(checked.stdout).toContain("✗ views/broken.stories.tsx, island");
		expect(checked.stdout).toContain("8 stories in 4 files, 1 failure.");
	});

	test("passes an app without stories", () => {
		let checked = run(writeApp({ "tsconfig.json": APP_FILES["tsconfig.json"]! }), "check");
		expect(checked).toMatchObject({ code: 0, stdout: "No stories found.\n" });
	});

	test("exits 2 when the config does not load", () => {
		let checked = run(
			writeApp({ ...APP_FILES, ".config/stories.tsx": `import "./gone";` }),
			"check",
		);
		expect(checked.code).toBe(2);
		expect(checked.stderr).toContain(".config/stories.tsx: ");
	});
});

test("says how to get Bun when it is missing", async () => {
	for (let args of [[], ["check"]]) {
		let missing = await invoke(cli, args);
		expect(missing.code).toBe(2);
		expect(missing.stderr).toContain("https://bun.com");
	}
});

test("rejects a port that is not one", async () => {
	expect((await invoke(cli, ["--port", "70000"])).code).toBe(2);
});
