/**
 * The repository CI script's helpers: local test entries cap their Vitest workers, hold as many
 * concurrency slots and key on the root files tests load, and example secrets fill only the apps
 * without a `.dev.vars`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import {
	appDoctorCommand,
	hasTypegen,
	LOCAL_TEST_WORKERS,
	missingDevVars,
	rootMarkdown,
	scopedWorkspaces,
	testInputs,
	testStep,
} from "./ci.js";

describe("testStep", () => {
	test("caps a local entry's workers and holds as many slots", () => {
		expect(testStep('"/repo/packages/jwt/"', "local")).toEqual({
			command: `bun run test "/repo/packages/jwt/" --maxWorkers=${LOCAL_TEST_WORKERS}`,
			weight: LOCAL_TEST_WORKERS,
		});
	});

	test("keeps a CI host's entry at Vitest's own worker count and one slot", () => {
		expect(testStep("--project root", "remote")).toEqual({
			command: "bun run test --project root",
			weight: 1,
		});
	});
});

describe("testInputs", () => {
	test("keeps the workspace and its dependencies, and narrows the root to what tests load", () => {
		let inputs = testInputs(["packages/jwt/**", "packages/result/**", "*"]);

		expect(inputs).toEqual(expect.arrayContaining(["packages/jwt/**", "packages/result/**"]));
		expect(inputs).toEqual(expect.arrayContaining(["bun.lock", "vite.config.ts", "test/**"]));
		expect(inputs).not.toContain("*");
	});
});

describe("scopedWorkspaces", () => {
	let blog = { name: "blog", path: "apps/blog", dependents: [] };
	let demo = { name: "demo", path: "apps/demo", dependents: [] };
	let jwt = { name: "@sdxc/jwt", path: "packages/jwt", dependents: ["blog"] };

	test("checks a scoped package's dependents with it", () => {
		expect(scopedWorkspaces([blog, demo, jwt], ["root", "packages/jwt"])).toEqual([blog, jwt]);
	});

	test("checks a scoped app alone, and everything in a full run", () => {
		expect(scopedWorkspaces([blog, demo, jwt], ["apps/demo"])).toEqual([demo]);
		expect(scopedWorkspaces([blog, demo, jwt], null)).toEqual([blog, demo, jwt]);
	});
});

describe("hasTypegen", () => {
	test("leaves out an app without a command line, which would fail a scoped run", () => {
		expect(hasTypegen({ scripts: { cli: "bun bootstrap/cli.ts" } })).toBe(true);
		expect(hasTypegen({ scripts: { dev: "sdxc-desktop dev" } })).toBe(false);
		expect(hasTypegen({})).toBe(false);
	});
});

describe("missingDevVars", () => {
	test("pairs only the apps without a .dev.vars with their example", async () => {
		let root = await mkdtemp(join(tmpdir(), "sdxc-ci-script-"));
		try {
			await mkdir(join(root, "apps/blog"), { recursive: true });
			await mkdir(join(root, "apps/reader"), { recursive: true });
			await writeFile(join(root, "apps/blog/.dev.vars"), "SECRET=mine\n");
			let examples = ["apps/blog/.env.example", "apps/reader/.env.example"];
			expect(await missingDevVars(root, examples)).toEqual([
				{ example: "apps/reader/.env.example", devVars: "apps/reader/.dev.vars" },
			]);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});
});

describe("rootMarkdown", () => {
	test("names the root Markdown files, which a scoped check cannot pass as a glob", async () => {
		let root = await mkdtemp(join(tmpdir(), "sdxc-ci-markdown-"));
		try {
			await writeFile(join(root, "README.md"), "# Readme\n");
			await writeFile(join(root, "AGENTS.md"), "# Agents\n");
			await writeFile(join(root, "notes.txt"), "not markdown\n");
			expect(await rootMarkdown(root)).toEqual(["AGENTS.md", "README.md"]);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});
});

describe("appDoctorCommand", () => {
	test("addresses the kit binary from the checkout root, which a run inside an app can reach", () => {
		expect(appDoctorCommand("/repo")).toEqual(["bun", "/repo/packages/kit/src/bin.ts", "doctor"]);
	});
});
