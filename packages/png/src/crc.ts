/**
 * CRC-32 as PNG defines it (reflected polynomial `0xEDB88320`), computed eight bytes per
 * step with the slicing-by-8 tables, so checking every chunk of a large file costs a
 * fraction of a byte-at-a-time loop. The tables are built on the first call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Eight 256-entry tables back to back: table `k` advances a byte that is `k` bytes from the end. */
let tables: Uint32Array | undefined;

/**
 * Checksums `bytes`, continuing from `previous` so a chunk's type and data can be fed
 * separately and end with the value one call over both gives.
 *
 * @example crc32(new TextEncoder().encode("123456789")) // 0xcbf43926
 */
export function crc32(bytes: Uint8Array, previous = 0): number {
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

/** The byte table and its seven shifted successors. */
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
