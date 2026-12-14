/**
 * Fuzz tests for `pdf.image()`, through each zlib variant: random bytes, truncated and
 * bit-flipped JPEG, PNG and WebP files, and random pixels always resolve to a `Result`, and
 * every image that reads also writes into a valid file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { decoded } from "@sdxc/image";
import { encode } from "@sdxc/png/encode";
import { isSuccess, unwrap } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import platform from "#platform/zlib";

import type { ZlibPlatform } from "./platform/types.js";

import { inspect } from "./inspect.js";
import { PDF } from "./pdf.js";
import node from "./platform/zlib.node.js";
import web from "./platform/zlib.web.js";

/** A seeded generator, so a failure reproduces. */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state * 16807) % 2147483647;
		return state / 2147483647;
	};
}

/** Files every format reads, as mutation seeds. */
async function seeds(): Promise<Uint8Array[]> {
	let webp = join(import.meta.dirname, "../../webp/src/fixtures");
	let files: Uint8Array[] = ["lossy-alpha.webp", "lossless-alpha.webp", "lossy-simple.webp"].map(
		(name) => new Uint8Array(readFileSync(join(webp, name))),
	);
	files.push(
		new Uint8Array(readFileSync(join(import.meta.dirname, "fixtures/progressive-420.jpg"))),
	);
	let next = random(3);
	let data = new Uint8ClampedArray(9 * 7 * 4).map(() => next() * 256);
	files.push(unwrap(await encode({ width: 9, height: 7, data }, { alpha: "keep" }).bytes()));
	return files;
}

/**
 * Reads `source` into a document and, when it reads, draws and writes it, failing the test
 * if anything throws or the file's cross-reference table is wrong.
 */
async function exercise(source: Parameters<PDF["image"]>[0]): Promise<void> {
	let pdf = new PDF();
	let result = await pdf.image(source);
	if (!isSuccess(result)) {
		expect(result.error.code).toMatch(/^(invalid|unsupported)-image$/);
		return;
	}
	pdf.page().image(result.data, { x: 0, y: 0, width: 10 });
	expect(inspect(await pdf.bytes()).xrefValid).toBe(true);
}

/**
 * Routes the package's zlib through `variant` for every test in the calling `describe`, so one
 * suite covers the `node:zlib` streams and the compression streams on Node.
 */
function useZlib(variant: ZlibPlatform): void {
	let { deflate, inflate } = variant;
	beforeEach(() => {
		vi.spyOn(platform, "deflate").mockImplementation(deflate);
		vi.spyOn(platform, "inflate").mockImplementation(inflate);
	});
	afterEach(() => {
		vi.restoreAllMocks();
	});
}

describe.each([node, web])("images through the $variant zlib", (variant) => {
	useZlib(variant);

	test("truncated and bit-flipped image files never throw", async () => {
		let next = random(7);
		for (let file of await seeds()) {
			for (let round = 0; round < 40; round++) {
				let bytes = new Uint8Array(file);
				let flips = 1 + Math.floor(next() * 4);
				for (let flip = 0; flip < flips; flip++) {
					let at = Math.floor(next() * bytes.length);
					bytes[at] = (bytes[at] ?? 0) ^ (1 << Math.floor(next() * 8));
				}
				let cut = next() < 0.3 ? Math.floor(next() * bytes.length) : bytes.length;
				await exercise(bytes.subarray(0, cut));
			}
		}
	}, 60_000);

	test("random bytes behind each signature never throw", async () => {
		let next = random(11);
		let signatures = [
			[0xff, 0xd8, 0xff],
			[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
			[0x52, 0x49, 0x46, 0x46, 0x40, 0, 0, 0, 0x57, 0x45, 0x42, 0x50],
			[],
		];
		for (let signature of signatures) {
			for (let round = 0; round < 50; round++) {
				let tail = Array.from({ length: Math.floor(next() * 200) }, () => Math.floor(next() * 256));
				await exercise(new Uint8Array([...signature, ...tail]));
			}
		}
	});

	test("random pixels of any size write a valid file", async () => {
		let next = random(13);
		for (let round = 0; round < 30; round++) {
			let width = 1 + Math.floor(next() * 40);
			let height = 1 + Math.floor(next() * 40);
			let offset = Math.floor(next() * 4);
			let buffer = new Uint8ClampedArray(offset + width * height * 4).map(() =>
				next() < 0.5 ? 255 : next() * 256,
			);
			await exercise(decoded({ width, height, data: buffer.subarray(offset) }));
		}
	});
});
