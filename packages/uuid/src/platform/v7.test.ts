/**
 * Runs the shared v7 cases against both variants on Node, holds them to identical strings over
 * every counter and random bytes, checks the threads pool resolves the `node` variant, and runs
 * the cases under Bun in a child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import platform from "#platform/v7";

import { V7_CASES } from "./v7.cases.js";
import node from "./v7.node.js";
import web from "./v7.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

describe.each([node, web])("the $variant variant", (variant) => {
	test.each(V7_CASES)("$name", ({ run }) => {
		let { actual, expected } = run(variant);
		expect(actual).toBe(expected);
	});
});

describe("node and web variants", () => {
	test("write the same string for every counter and random bytes", () => {
		let random = crypto.getRandomValues(new Uint8Array(8 * 4096));
		for (let counter = 0; counter <= 0xfff; counter++) {
			let prefix = `${(counter * 7919).toString(16).padStart(8, "0")}-${counter.toString(16).padStart(4, "0")}-`;
			expect(node.write(prefix, counter, random, counter * 8)).toBe(
				web.write(prefix, counter, random, counter * 8),
			);
		}
	});
});

describe("#platform/v7", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the web variant under Bun, writing every case",
		async () => {
			let probe = fileURLToPath(new URL("./v7.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as { variant: string; written: string[] };
			expect(report.variant).toBe("web");
			expect(report.written).toEqual(V7_CASES.map((entry) => entry.run(web).expected));
		},
		30_000,
	);
});
