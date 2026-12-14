/**
 * Runs the shared decompression cases against both variants on Node, then holds the variants
 * to identical output over every font fixture compressed at several settings, checks the
 * threads pool resolves the `node` variant, and runs the cases under Bun in a child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { brotliCompressSync, constants, deflateSync } from "node:zlib";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import platform from "#platform/decompress";

import type { DecompressComparison } from "./decompress.cases.js";

import { DECOMPRESS_CASES, outcome } from "./decompress.cases.js";
import node from "./decompress.node.js";
import web from "./decompress.web.js";

const execFileAsync = promisify(execFile);

/** The fixture folder every font file is read from. */
const FIXTURES = fileURLToPath(new URL("../fixtures/", import.meta.url));

/** Every font fixture, as WOFF and WOFF2 compress them and as their decoded tables are. */
const FONTS = globSync("**/*.{ttf,otf,woff,woff2}", { cwd: FIXTURES }).sort();

/** Whether two byte arrays hold the same bytes. */
function same(left: Uint8Array, right: Uint8Array): boolean {
	return Buffer.from(left).equals(Buffer.from(right));
}

describe.each([node, web])("the $variant variant", (variant) => {
	test.each(DECOMPRESS_CASES)("answers $name", (check) => {
		let { actual, expected } = check.run(variant);
		expect(actual).toEqual(expected);
	});
});

describe("both variants over the font fixtures", () => {
	test.each(FONTS)("inflate %s to identical bytes at levels 1, 6 and 9", (file) => {
		let data = new Uint8Array(readFileSync(`${FIXTURES}${file}`));
		for (let level of [1, 6, 9]) {
			let stream = deflateSync(data, { level });
			let fromNode = unwrap(node.inflate(stream, data.length));
			expect(same(fromNode, unwrap(web.inflate(stream, data.length)))).toBe(true);
			expect(same(fromNode, data)).toBe(true);
		}
	});

	test.each(FONTS)("decompress %s from Brotli to identical bytes at qualities 4 and 11", (file) => {
		let data = new Uint8Array(readFileSync(`${FIXTURES}${file}`));
		for (let quality of [4, 11]) {
			let stream = brotliCompressSync(data, {
				params: { [constants.BROTLI_PARAM_QUALITY]: quality },
			});
			let fromNode = unwrap(node.decompressBrotli(stream, data.length));
			expect(same(fromNode, unwrap(web.decompressBrotli(stream, data.length)))).toBe(true);
			expect(same(fromNode, data)).toBe(true);
		}
	});

	test.each(FONTS)("fail %s with the same code when the stream is cut short", (file) => {
		let data = new Uint8Array(readFileSync(`${FIXTURES}${file}`));
		let zlib = deflateSync(data).subarray(0, 64);
		let brotli = brotliCompressSync(data).subarray(0, 64);

		expect(outcome(node.inflate(zlib, data.length))).toEqual(
			outcome(web.inflate(zlib, data.length)),
		);
		expect(outcome(node.decompressBrotli(brotli, data.length))).toEqual(
			outcome(web.decompressBrotli(brotli, data.length)),
		);
	});
});

describe("#platform/decompress", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test("resolves the node variant under Bun, answering every case the same", async () => {
		let probe = fileURLToPath(new URL("./decompress.probe.ts", import.meta.url));
		let { stdout } = await execFileAsync("bun", [probe]);
		let report = JSON.parse(stdout) as {
			variant: string;
			outcomes: (DecompressComparison & { name: string })[];
		};

		expect(report.variant).toBe("node");
		expect(report.outcomes.map((result) => result.name)).toEqual(
			DECOMPRESS_CASES.map((check) => check.name),
		);
		for (let result of report.outcomes) expect(result.actual, result.name).toEqual(result.expected);
	}, 30_000);
});
