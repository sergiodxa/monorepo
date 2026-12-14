/**
 * CRC-32 in plain TypeScript, the variant workerd, browsers and any other runtime resolve.
 * The lookup table is built on the first call, so importing the module costs a Worker
 * nothing at startup.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Crc32Platform } from "./types.js";

/** The 256-entry table, filled by the first {@link crc32} call and reused after it. */
let table: Uint32Array | undefined;

/** Feeds every byte through the table, one byte at a time. */
function crc32(bytes: Uint8Array, previous: number): number {
	let lookup = (table ??= buildTable());
	let crc = ~previous;
	for (let index = 0; index < bytes.length; index++) {
		crc = (lookup[(crc ^ (bytes[index] as number)) & 0xff] as number) ^ (crc >>> 8);
	}
	return ~crc >>> 0;
}

/** Computes the remainder of every byte value divided by the reflected polynomial. */
function buildTable(): Uint32Array {
	let lookup = new Uint32Array(256);
	for (let index = 0; index < 256; index++) {
		let value = index;
		for (let bit = 0; bit < 8; bit++) {
			value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
		}
		lookup[index] = value >>> 0;
	}
	return lookup;
}

/** The table-driven checksum. */
export default { variant: "web", crc32 } satisfies Crc32Platform;
