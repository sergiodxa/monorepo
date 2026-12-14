/**
 * Runs the shared digest cases against both variants on Node, holds the variants to identical
 * bytes over every length across three blocks and every HMAC key length past two blocks, checks
 * the threads pool resolves the `node` variant, and runs the cases under Bun in a child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import platform from "#platform/digest";

import { ALGORITHMS, DIGEST_CASES, noise } from "./digest.cases.js";
import node from "./digest.node.js";
import web from "./digest.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

describe.each([node, web])("the $variant variant", (variant) => {
	test.each(DIGEST_CASES)("computes $name", ({ run }) => {
		let { actual, expected } = run(variant);
		expect(actual).toBe(expected);
	});

	test("returns a fresh buffer that owns its whole ArrayBuffer", () => {
		let first = variant.digest("sha256", noise(10));
		let second = variant.hmac("md5", noise(5), noise(10));
		expect(first.byteOffset).toBe(0);
		expect(first.buffer.byteLength).toBe(32);
		expect(second.buffer.byteLength).toBe(16);
	});
});

describe("node and web variants", () => {
	test.each(ALGORITHMS)("digest every length up to three blocks the same with %s", (algorithm) => {
		let source = noise(200);
		for (let length = 0; length <= 200; length++) {
			let message = source.subarray(0, length);
			expect(node.digest(algorithm, message)).toEqual(web.digest(algorithm, message));
		}
	});

	test.each(ALGORITHMS)("sign with every key length up to 200 the same with %s", (algorithm) => {
		let source = noise(200);
		let message = noise(77);
		for (let length = 0; length <= 200; length++) {
			let key = source.subarray(0, length);
			expect(node.hmac(algorithm, key, message)).toEqual(web.hmac(algorithm, key, message));
		}
	});
});

describe("#platform/digest", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the node variant under Bun, computing every case",
		async () => {
			let probe = fileURLToPath(new URL("./digest.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as { variant: string; computed: string[] };
			expect(report.variant).toBe("node");
			expect(report.computed).toEqual(DIGEST_CASES.map((entry) => entry.run(web).expected));
		},
		30_000,
	);
});
