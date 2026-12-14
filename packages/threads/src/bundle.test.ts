/**
 * What a bundler ships for each runtime: the `workerd` and `browser` conditions select variants
 * with no `node:` import, so a Worker uploads and a page loads without polyfills, and only the
 * `node` condition pulls in `worker_threads`. Bun's bundler stands in for every consumer's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

/** Bundles the package entry with `bun build` and the given flags, returning the code. */
async function bundle(...flags: string[]): Promise<string> {
	let entry = join(import.meta.dirname, "index.ts");
	let { stdout } = await promisify(execFile)("bun", ["build", entry, ...flags], {
		maxBuffer: 16 * 1024 * 1024,
	});
	return stdout;
}

describe("bundles", () => {
	test("for workerd hold the inline variant and no node: import", async () => {
		let code = await bundle("--target=browser", "--conditions=workerd");
		expect(code).not.toContain("node:");
		expect(code).not.toContain("new Worker(");
	});

	test("for browsers hold the Web Worker variant and no node: import", async () => {
		let code = await bundle("--target=browser");
		expect(code).not.toContain("node:");
		expect(code).toContain("createObjectURL");
	});

	test("for Node hold the worker_threads variant", async () => {
		let code = await bundle("--target=node");
		expect(code).toContain('from "node:worker_threads"');
	});
});
