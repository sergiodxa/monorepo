/**
 * Tests for `deflateEnd` over zlib streams from `node:zlib`: stored, fixed and dynamic
 * blocks end where the Adler-32 starts, bytes after the stream are ignored, and a stream cut
 * short or with an invalid header has no end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { deflateSync } from "node:zlib";

import { describe, expect, test } from "vitest";

import { deflateEnd } from "./deflate-end.js";

/** Bytes that compress with matches and literals alike. */
const TEXT = Uint8Array.from(
	{ length: 70_000 },
	(_, index) => ((index * 7919) % 251) ^ (index >> 9),
);

describe("deflateEnd", () => {
	test.each([
		["stored blocks", 0, TEXT],
		["fixed codes", 9, Uint8Array.of(1, 2, 3)],
		["dynamic codes", 9, TEXT],
		["an empty stream", 6, new Uint8Array(0)],
	])("finds the end of %s", (_, level, input) => {
		let zlib = new Uint8Array(deflateSync(input, { level }));
		expect(deflateEnd(zlib)).toBe(zlib.length - 4);
	});

	test("ignores the checksum and bytes after the stream", () => {
		let zlib = new Uint8Array(deflateSync(TEXT));
		let padded = Uint8Array.from([...zlib.subarray(0, -4), 0, 0, 0, 0, 9, 9, 9]);
		expect(deflateEnd(padded)).toBe(zlib.length - 4);
	});

	test("finds no end in a stream cut short or a header that is not zlib", () => {
		let zlib = new Uint8Array(deflateSync(TEXT));
		expect(deflateEnd(zlib.subarray(0, zlib.length >> 1))).toBeUndefined();
		expect(deflateEnd(Uint8Array.of(1, 2, 3, 4))).toBeUndefined();
		expect(deflateEnd(new Uint8Array(0))).toBeUndefined();
	});
});
