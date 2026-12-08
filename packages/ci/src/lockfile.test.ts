/**
 * Tests for slicing `bun.lock` per workspace: a slice follows linked workspaces and nested
 * copies, keeps the root's tooling and settings, and a cache key over it ignores a dependency
 * change in a workspace the step does not test.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test } from "vitest";

import type { BunLockfile } from "./lockfile.js";

import { cacheKey } from "./cache.js";
import { lockfileSlice, parseBunLockfile } from "./lockfile.js";
import { createRepo, removeRepos, writeFiles } from "./test-repo.js";

afterEach(removeRepos);

/**
 * A lockfile for a root with a tooling dependency and a linked tool, and three workspaces:
 * `a` links `b` and holds its own nested `left-pad`, `b` uses `chalk`, `c` uses `is-odd`.
 */
function lockfile(versions: { isOdd?: string; chalk?: string; override?: string } = {}): string {
	let { isOdd = "1.0.0", chalk = "5.0.0", override = "1.0.0" } = versions;
	return `{
  "lockfileVersion": 1,
  "workspaces": {
    "": {
      "name": "root",
      "devDependencies": { "vitest": "^4.0.0", "@x/tool": "workspace:*", },
    },
    "packages/a": { "name": "@x/a", "dependencies": { "@x/b": "workspace:*", "left-pad": "^2.0.0", }, },
    "packages/b": { "name": "@x/b", "dependencies": { "chalk": "^5.0.0", }, },
    "packages/c": { "name": "@x/c", "dependencies": { "is-odd": "^1.0.0", }, },
    "packages/tool": { "name": "@x/tool", "dependencies": { "lodash": "^4.0.0", }, },
  },
  "overrides": { "tinypool": "${override}", },
  "packages": {
    "@x/a": ["@x/a@workspace:packages/a"],
    "@x/b": ["@x/b@workspace:packages/b"],
    "@x/c": ["@x/c@workspace:packages/c"],
    "@x/tool": ["@x/tool@workspace:packages/tool"],
    "vitest": ["vitest@4.0.0", "", { "dependencies": { "tinypool": "^1.0.0", }, }, "sha512-v"],
    "tinypool": ["tinypool@1.0.0", "", {}, "sha512-t"],
    "left-pad": ["left-pad@1.0.0", "", {}, "sha512-l1"],
    "@x/a/left-pad": ["left-pad@2.0.0", "", {}, "sha512-l2"],
    "chalk": ["chalk@${chalk}", "", {}, "sha512-c"],
    "is-odd": ["is-odd@${isOdd}", "", {}, "sha512-o"],
    "lodash": ["lodash@4.0.0", "", {}, "sha512-d, with a comma,]"],
  },
}
`;
}

/** `text` parsed, failing the test when it does not parse. */
function parsed(text: string): BunLockfile {
	let result = parseBunLockfile(text);
	if (result.status !== "success") expect.fail(result.error.message);
	return result.data;
}

/** The package keys a slice of `text` for `workspaces` holds. */
function slicedKeys(text: string, workspaces: string[]): string[] {
	let slice = JSON.parse(lockfileSlice(parsed(text), workspaces)) as { packages: [string][] };
	return slice.packages.map(([key]) => key);
}

describe("parseBunLockfile", () => {
	test("reads Bun's trailing commas and keeps commas inside strings", () => {
		let lock = parsed(lockfile());

		expect(lock.packages?.["lodash"]?.[3]).toBe("sha512-d, with a comma,]");
		expect(Object.keys(lock.workspaces ?? {})).toContain("packages/c");
	});

	test("fails on text that is not JSON", () => {
		expect(parseBunLockfile("{ nope").status).toBe("failure");
	});
});

describe("lockfileSlice", () => {
	test("follows linked workspaces and the nearest nested copy, with the root's tooling", () => {
		let keys = slicedKeys(lockfile(), ["packages/a"]);

		expect(keys).toEqual(
			expect.arrayContaining(["@x/a/left-pad", "@x/b", "chalk", "vitest", "tinypool"]),
		);
		expect(keys).not.toContain("left-pad");
		expect(keys).not.toContain("is-odd");
		expect(keys).not.toContain("lodash");
	});

	test("stays the same when a workspace outside the slice changes a dependency", () => {
		let before = lockfileSlice(parsed(lockfile()), ["packages/a"]);
		let after = lockfileSlice(parsed(lockfile({ isOdd: "1.1.0" })), ["packages/a"]);

		expect(after).toBe(before);
	});

	test("changes with a linked workspace's dependency or a lockfile setting", () => {
		let before = lockfileSlice(parsed(lockfile()), ["packages/a"]);

		expect(lockfileSlice(parsed(lockfile({ chalk: "5.1.0" })), ["packages/a"])).not.toBe(before);
		expect(lockfileSlice(parsed(lockfile({ override: "1.1.0" })), ["packages/a"])).not.toBe(before);
	});
});

describe("cacheKey with a lockfile share", () => {
	test("keeps the key across another workspace's bump, which changes a whole-file key", async () => {
		let root = await createRepo({ "bun.lock": lockfile() });
		let input = { identity: "test", inputs: ["bun.lock"], env: [] };
		let sliced = { ...input, lockfile: ["packages/a"] };
		let slicedBefore = await cacheKey(root, sliced, {});
		let wholeBefore = await cacheKey(root, input, {});

		await writeFiles(root, { "bun.lock": lockfile({ isOdd: "1.1.0" }) });

		expect(await cacheKey(root, sliced, {})).toEqual(slicedBefore);
		expect(await cacheKey(root, input, {})).not.toEqual(wholeBefore);
	});
});
