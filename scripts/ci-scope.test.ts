/**
 * The scope of a hosted CI run: an app's change covers that app, a package's covers everything
 * that depends on it, documents cover nothing of their own, and shared files cover it all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { scopedWorkspaces } from "../.config/sdxc/ci.js";

import { scopeFlags, scopeOfFiles, workspacesOfLockfile } from "./ci-scope.js";

/** `result` ← `jwt` ← `blog`, plus two apps that depend on neither. */
const WORKSPACES = [
	{ name: "blog", path: "apps/blog", dependents: [] },
	{ name: "civitas", path: "apps/civitas", dependents: [] },
	{ name: "sdxc-site", path: "apps/sdxc-site", dependents: [] },
	{ name: "@sdxc/jwt", path: "packages/jwt", dependents: ["blog"] },
	{ name: "@sdxc/result", path: "packages/result", dependents: ["@sdxc/jwt", "blog"] },
];

/** The paths a run over `files` covers. */
function covered(files: string[]): string[] {
	let { changed } = scopeOfFiles(files, WORKSPACES);
	return scopedWorkspaces(WORKSPACES, changed).map((workspace) => workspace.path);
}

describe("scopeOfFiles", () => {
	test("covers only the app that changed", () => {
		expect(covered(["apps/blog/app/a.ts"])).toEqual(["apps/blog"]);
	});

	test("covers a package with its direct and indirect dependents", () => {
		expect(covered(["packages/result/src/a.ts"])).toEqual([
			"apps/blog",
			"packages/jwt",
			"packages/result",
		]);
	});

	test("adds the docs site for what it renders of a package", () => {
		expect(covered(["packages/jwt/README.md"])).toContain("apps/sdxc-site");
	});

	test("leaves out documents that ride along with a change", () => {
		expect(covered(["apps/blog/a.ts", "AGENTS.md", "docs/adr/ADR-001-a.md"])).toEqual([
			"apps/blog",
		]);
	});

	test("leaves out the configuration of coding agents", () => {
		expect(covered([".claude/launch.json", ".agents/skills/sdxc-ci/SKILL.md"])).toEqual([]);
	});

	test("covers the app whose decision records changed", () => {
		expect(covered(["docs/adr/civitas/ADR-001-a.md"])).toEqual(["apps/civitas"]);
		expect(covered(["docs/adr/spec/ADR-001-a.md"])).toEqual([]);
	});

	test.each([
		"bun.lock",
		"vite.config.ts",
		".github/workflows/ci.yml",
		"docs/vendor/gfm/spec.json",
		"packages/deleted/src/a.ts",
	])("covers everything when %s changed", (file) => {
		expect(scopeOfFiles(["apps/blog/a.ts", file], WORKSPACES)).toEqual({
			changed: null,
			everythingBecause: file,
		});
		expect(covered([file])).toHaveLength(WORKSPACES.length);
	});
});

describe("workspacesOfLockfile", () => {
	/** A lockfile where `blog` links `jwt`, which installs `jose`; `civitas` installs `three`. */
	function lockfile(versions: { jose?: string; three?: string; vitest?: string }): string {
		let { jose = "1.0.0", three = "1.0.0", vitest = "1.0.0" } = versions;
		return JSON.stringify({
			lockfileVersion: 1,
			workspaces: {
				"": { name: "repo", devDependencies: { vitest: "*" } },
				"apps/blog": { name: "blog", dependencies: { "@sdxc/jwt": "workspace:*" } },
				"apps/civitas": { name: "civitas", dependencies: { three: "*" } },
				"packages/jwt": { name: "@sdxc/jwt", dependencies: { jose: "*" } },
			},
			packages: {
				"@sdxc/jwt": ["@sdxc/jwt@workspace:packages/jwt"],
				jose: [`jose@${jose}`, "", {}, "sha"],
				three: [`three@${three}`, "", {}, "sha"],
				vitest: [`vitest@${vitest}`, "", {}, "sha"],
			},
		});
	}

	let workspaces = ["apps/blog", "apps/civitas", "packages/jwt"].map((path) => ({ path }));

	test("finds the workspaces that install what changed", () => {
		expect(workspacesOfLockfile(lockfile({}), lockfile({ three: "2.0.0" }), workspaces)).toEqual([
			"apps/civitas",
		]);
		expect(workspacesOfLockfile(lockfile({}), lockfile({ jose: "2.0.0" }), workspaces)).toEqual([
			"apps/blog",
			"packages/jwt",
		]);
	});

	test("answers every workspace for the root's tooling or a lockfile it cannot read", () => {
		expect(workspacesOfLockfile(lockfile({}), lockfile({ vitest: "2.0.0" }), workspaces)).toBe(
			null,
		);
		expect(workspacesOfLockfile("", lockfile({}), workspaces)).toBe(null);
	});

	test("narrows a run whose only shared file is the lockfile", () => {
		expect(scopeOfFiles(["bun.lock"], WORKSPACES, ["apps/civitas"]).changed).toEqual([
			"apps/civitas",
		]);
		expect(scopeOfFiles(["bun.lock", "vite.config.ts"], WORKSPACES, []).changed).toBe(null);
	});
});

describe("scopeFlags", () => {
	test("keeps the root suites in every narrowed run", () => {
		expect(scopeFlags(["apps/blog"])).toBe("--scope root --scope apps/blog");
		expect(scopeFlags([])).toBe("--scope root");
	});

	test("narrows nothing for the whole repository", () => {
		expect(scopeFlags(null)).toBe("");
	});
});
