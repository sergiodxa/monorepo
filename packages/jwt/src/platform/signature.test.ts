/**
 * Runs the shared signature cases against the Node and web variants in the threads pool, holds
 * the decoders to a reference base64url decoder over generated segments, checks the threads pool
 * resolves the `node` variant, and runs the cases under Bun in a child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import platform from "#platform/signature";

import { SIGNATURE_CASES } from "./signature.cases.js";
import node from "./signature.node.js";
import web from "./signature.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

/** Characters a generated segment draws from: the alphabet, both base64 extras, padding, spaces. */
const CHARACTERS = "AQZaz09-_+/= \n\té".split("");

/**
 * A seeded generator, so every run decodes the same segments.
 *
 * @param seed - The starting state.
 */
function mulberry32(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
	};
}

/**
 * What a base64url decoder answers for `segment`, or `null` when it refuses it. `atob` reads
 * whitespace, padding and spare bits by the rules `Uint8Array.fromBase64` follows, and every
 * supported Node has it; its own two extra characters are refused, as base64url does.
 *
 * @param segment - The segment.
 */
function reference(segment: string): number[] | null {
	if (/[+/]/.test(segment)) return null;
	try {
		let binary = atob(segment.replaceAll("-", "+").replaceAll("_", "/"));
		return Array.from(binary, (character) => character.charCodeAt(0));
	} catch {
		return null;
	}
}

describe.each([node, web])("the $variant variant", (variant) => {
	test.each(SIGNATURE_CASES)("$name", async ({ run }) => {
		let { actual, expected } = await run(variant);
		expect(actual).toEqual(expected);
	});

	test("decodes every generated segment as the reference decoder does", () => {
		let random = mulberry32(0x5eed);
		for (let round = 0; round < 20_000; round++) {
			let length = Math.floor(random() * (round % 10 === 0 ? 200 : 12));
			let segment = "";
			for (let index = 0; index < length; index++) {
				segment += CHARACTERS[Math.floor(random() * CHARACTERS.length)];
			}
			let bytes = variant.bytes(segment);
			expect(bytes ? [...bytes] : null, segment).toEqual(reference(segment));
		}
	});
});

describe("#platform/signature", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the bun variant under Bun, answering every case",
		async () => {
			let probe = fileURLToPath(new URL("./signature.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as { variant: string; outcomes: unknown[] };
			expect(report.variant).toBe("bun");
			let expected = await Promise.all(
				SIGNATURE_CASES.map(async (entry) => (await entry.run(web)).expected),
			);
			expect(report.outcomes).toEqual(expected);
		},
		60_000,
	);
});
