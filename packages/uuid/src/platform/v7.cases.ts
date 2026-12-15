/**
 * What every `#platform/v7` variant must write, written once and run on each runtime: the threads
 * pool, workerd, Chromium and a Bun child process. Fixed clocks and bytes pin the exact string,
 * including the counter at both ends of its range and every random byte at both extremes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { V7Platform } from "./types.js";

/** One value a variant writes, beside the string it must equal. */
export interface V7Case {
	name: string;
	run: (variant: V7Platform) => { actual: string; expected: string };
}

/** The bytes a case writes from, with three leading bytes so `at` is read as an offset. */
function bytes(values: number[]): Uint8Array {
	return Uint8Array.from([0xee, 0xee, 0xee, ...values]);
}

/** A case that writes one value at offset 3 of its bytes. */
function writeCase(
	name: string,
	prefix: string,
	counter: number,
	random: number[],
	expected: string,
): V7Case {
	return {
		name,
		run: (variant) => ({ actual: variant.write(prefix, counter, bytes(random), 3), expected }),
	};
}

/** Every case, in a fixed order. */
export const V7_CASES: V7Case[] = [
	writeCase(
		"writes zero bytes and a zero counter",
		"00000000-0000-",
		0,
		[0, 0, 0, 0, 0, 0, 0, 0],
		"00000000-0000-7000-8000-000000000000",
	),
	writeCase(
		"writes every bit set, keeping the version and variant",
		"ffffffff-ffff-",
		0xfff,
		[0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff],
		"ffffffff-ffff-7fff-bfff-ffffffffffff",
	),
	writeCase(
		"writes a real timestamp, a seeded counter and mixed bytes in order",
		"019a6f3e-5c21-",
		0x7a4,
		[0x1d, 0x3e, 0x8f, 0x1a, 0x2b, 0x3c, 0x4d, 0x5e],
		"019a6f3e-5c21-77a4-9d3e-8f1a2b3c4d5e",
	),
	writeCase(
		"masks the variant byte's top two bits",
		"019a6f3e-5c21-",
		0x001,
		[0x40, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f, 0x10],
		"019a6f3e-5c21-7001-800a-0b0c0d0e0f10",
	),
	{
		name: "writes the next prefix after a change of millisecond",
		run: (variant) => {
			let random = bytes([1, 2, 3, 4, 5, 6, 7, 8]);
			let first = variant.write("019a6f3e-5c21-", 5, random, 3);
			let second = variant.write("019a6f3e-5c22-", 5, random, 3);
			return {
				actual: `${first} ${second}`,
				expected: "019a6f3e-5c21-7005-8102-030405060708 019a6f3e-5c22-7005-8102-030405060708",
			};
		},
	},
];
