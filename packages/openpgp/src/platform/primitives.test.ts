import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

/**
 * Runs the shared primitives cases against both variants on Node, holds them to signatures
 * each verifies from the other, checks the threads pool resolves the `node` variant, and runs
 * the cases under Bun in a child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import platform from "#platform/primitives";

import type { SigningMaterial } from "./types.js";

import { PRIMITIVES_CASES } from "./primitives.cases.js";
import node from "./primitives.node.js";
import web from "./primitives.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

describe.each([node, web])("the $variant variant", (variant) => {
	test.each(PRIMITIVES_CASES)("computes $name", async ({ run }) => {
		let { actual, expected } = await run(variant);
		expect(actual).toBe(expected);
	});
});

describe("node and web variants", () => {
	test("digest every length across two SHA-512 blocks, split anywhere, the same", async () => {
		let source = new Uint8Array(300).map((_, index) => (index * 37) & 0xff);
		for (let length = 0; length <= 300; length += 7) {
			let message = source.subarray(0, length);
			let parts = [message.subarray(0, length >> 1), message.subarray(length >> 1)];
			expect(await node.digest("SHA-512", parts)).toEqual(await web.digest("SHA-512", [message]));
		}
	});

	test("verify each other's ECDSA P-521 signatures", async () => {
		let pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-521" }, true, [
			"sign",
		])) as CryptoKeyPair;
		let point = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
		let jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
		let material: SigningMaterial = { kind: "ecdsa", curve: "P-521", size: 66, point };
		let parts = [Uint8Array.of(1), Uint8Array.of(2, 3)];
		let byNode = unwrap(await node.sign(material, jwk, "SHA-512", parts));
		let byWeb = unwrap(await web.sign(material, jwk, "SHA-512", parts));
		expect(await web.verify(material, "SHA-512", parts, byNode)).toBe(true);
		expect(await node.verify(material, "SHA-512", parts, byWeb)).toBe(true);
	});
});

describe("#platform/primitives", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the node variant under Bun, computing every case",
		async () => {
			let probe = fileURLToPath(new URL("./primitives.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as {
				variant: string;
				computed: Array<{ actual: string; expected: string }>;
			};
			expect(report.variant).toBe("node");
			for (let [index, entry] of report.computed.entries())
				expect(entry.actual, PRIMITIVES_CASES[index]?.name).toBe(entry.expected);
			expect(report.computed).toHaveLength(PRIMITIVES_CASES.length);
		},
		30_000,
	);
});
