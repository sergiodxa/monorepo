/**
 * CRC-32 in plain TypeScript, the variant workerd, browsers and any other runtime resolve. It
 * advances eight bytes per step through the slicing-by-8 tables, which are built on the first
 * call, so importing the module costs a Worker nothing at startup.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Crc32Platform } from "./types.js";

/** Eight 256-entry tables back to back: table `k` advances a byte that is `k` bytes from the end. */
let tables: Uint32Array | undefined;

/** Feeds eight bytes per step through the tables, then the remainder one byte at a time. */
function crc32(bytes: Uint8Array, previous: number): number {
	let t = (tables ??= buildTables());
	let crc = ~previous;
	let length = bytes.length;
	let index = 0;
	for (let end = length - 7; index < end; index += 8) {
		let low =
			crc ^
			((bytes[index] as number) |
				((bytes[index + 1] as number) << 8) |
				((bytes[index + 2] as number) << 16) |
				((bytes[index + 3] as number) << 24));
		crc =
			(t[1792 + (low & 0xff)] as number) ^
			(t[1536 + ((low >>> 8) & 0xff)] as number) ^
			(t[1280 + ((low >>> 16) & 0xff)] as number) ^
			(t[1024 + (low >>> 24)] as number) ^
			(t[768 + (bytes[index + 4] as number)] as number) ^
			(t[512 + (bytes[index + 5] as number)] as number) ^
			(t[256 + (bytes[index + 6] as number)] as number) ^
			(t[bytes[index + 7] as number] as number);
	}
	for (; index < length; index++) {
		crc = (t[(crc ^ (bytes[index] as number)) & 0xff] as number) ^ (crc >>> 8);
	}
	return ~crc >>> 0;
}

/** The byte table for the reflected polynomial `0xEDB88320` and its seven shifted successors. */
function buildTables(): Uint32Array {
	let t = new Uint32Array(256 * 8);
	for (let index = 0; index < 256; index++) {
		let value = index;
		for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
		t[index] = value >>> 0;
	}
	for (let index = 0; index < 256; index++) {
		let value = t[index] as number;
		for (let k = 1; k < 8; k++) {
			value = (t[value & 0xff] as number) ^ (value >>> 8);
			t[k * 256 + index] = value;
		}
	}
	return t;
}

/** The slicing-by-8 checksum. */
export default { variant: "web", crc32 } satisfies Crc32Platform;
