/**
 * Tests for `bun run bench`'s discovery: every workspace with a `bench/cases.ts` under the root
 * `workspaces` globs, and none without one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/// <reference types="bun" />
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vitest";

import { benchWorkspaces } from "./bench.js";

test("finds the workspaces that keep a bench/cases.ts", async () => {
	let root = await mkdtemp(join(tmpdir(), "bench-workspaces-"));
	await writeFile(
		join(root, "package.json"),
		JSON.stringify({ workspaces: ["apps/*", "packages/*"] }),
	);
	for (let directory of ["packages/zeta/bench", "packages/alpha/bench", "apps/site/bench"]) {
		await mkdir(join(root, directory), { recursive: true });
		await writeFile(join(root, directory, "cases.ts"), "export const SUITE = {};\n");
	}
	await mkdir(join(root, "packages/plain/src"), { recursive: true });
	expect(benchWorkspaces(root)).toEqual(["apps/site", "packages/alpha", "packages/zeta"]);
});
