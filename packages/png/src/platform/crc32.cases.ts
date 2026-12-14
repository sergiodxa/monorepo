/**
 * The cases every `#platform/crc32` variant must pass, written once and run on each runtime:
 * the threads pool, workerd, Chromium and a Bun child process. Each case answers what the
 * variant computed beside what it must equal, so every runner compares the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Crc32Platform } from "./types.js";

/** A variant's answer and the value it must equal exactly. */
export interface Crc32Outcome {
	actual: number;
	expected: number;
}

/** One named check against a variant. */
export interface Crc32Case {
	name: string;
	run(platform: Crc32Platform): Crc32Outcome;
}

/** Lengths around the table and word boundaries, plus one large buffer. */
const LENGTHS = [0, 1, 7, 8, 9, 63, 64, 65, 1000, 1 << 20];

/** CRC-32 one bit at a time, straight from the polynomial: the value every variant must give. */
const reference = {
	crc32(bytes: Uint8Array, previous: number): number {
		let crc = ~previous;
		for (let byte of bytes) {
			crc ^= byte;
			for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
		}
		return ~crc >>> 0;
	},
};

/** Deterministic pseudo-random bytes, the same on every runtime. */
function noise(length: number, seed: number): Uint8Array {
	let bytes = new Uint8Array(length);
	let state = seed;
	for (let index = 0; index < length; index++) {
		state = (Math.imul(state, 1103515245) + 12345) >>> 0;
		bytes[index] = state >>> 24;
	}
	return bytes;
}

/** Every case, in the order the runners report them. */
export const CRC32_CASES: Crc32Case[] = [
	{
		name: "the standard check value for 123456789",
		run: (platform) => ({
			actual: platform.crc32(new TextEncoder().encode("123456789"), 0),
			expected: 0xcbf43926,
		}),
	},
	{
		name: "an unsigned value for four 0xff bytes",
		run: (platform) => ({
			actual: platform.crc32(new Uint8Array([0xff, 0xff, 0xff, 0xff]), 0),
			expected: 0xffffffff,
		}),
	},
	...LENGTHS.map((length): Crc32Case => ({
		name: `the reference value for ${length} bytes`,
		run: (platform) => {
			let bytes = noise(length, length + 1);
			return { actual: platform.crc32(bytes, 0), expected: reference.crc32(bytes, 0) };
		},
	})),
	{
		name: "a view into a larger buffer, reading only its own bytes",
		run: (platform) => {
			let bytes = noise(4096, 3).subarray(17, 3000);
			return { actual: platform.crc32(bytes, 0), expected: reference.crc32(bytes, 0) };
		},
	},
	{
		name: "chunks fed through previous, matching one call over the whole buffer",
		run: (platform) => {
			let bytes = noise(100_000, 9);
			let running = 0;
			for (let start = 0; start < bytes.length; start += 4093) {
				running = platform.crc32(bytes.subarray(start, start + 4093), running);
			}
			return { actual: running, expected: reference.crc32(bytes, 0) };
		},
	},
	{
		name: "a continuation from a previous value with the high bit set",
		run: (platform) => {
			let bytes = noise(333, 11);
			return {
				actual: platform.crc32(bytes, 0xdeadbeef),
				expected: reference.crc32(bytes, 0xdeadbeef),
			};
		},
	},
];
