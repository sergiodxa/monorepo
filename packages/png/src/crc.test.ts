/**
 * Tests for `crc32`: the check value PNG's specification gives, agreement with a
 * byte-at-a-time reference at every length around the eight-byte step, and continuation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import { crc32 } from "./crc.js";

/** CRC-32 one byte and one bit at a time, straight from the polynomial. */
function reference(bytes: Uint8Array): number {
	let crc = 0xffffffff;
	for (let byte of bytes) {
		crc ^= byte;
		for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
	}
	return ~crc >>> 0;
}

describe("crc32", () => {
	test("matches the standard check value", () => {
		expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
	});

	test("matches a bitwise reference at every length up to 40 bytes", () => {
		let bytes = Uint8Array.from({ length: 40 }, (_, index) => (index * 97 + 13) & 0xff);
		for (let length = 0; length <= bytes.length; length++) {
			expect(crc32(bytes.subarray(0, length))).toBe(reference(bytes.subarray(0, length)));
		}
	});

	test("continues from a previous value", () => {
		let bytes = Uint8Array.from({ length: 29 }, (_, index) => index * 5);
		expect(crc32(bytes.subarray(11), crc32(bytes.subarray(0, 11)))).toBe(crc32(bytes));
	});
});
