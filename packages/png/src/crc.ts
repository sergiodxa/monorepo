/**
 * CRC-32 as PNG defines it (reflected polynomial `0xEDB88320`), through the runtime's fastest
 * implementation: zlib's native checksum on Node and Bun, slicing-by-8 tables elsewhere, so
 * checking every chunk of a large file costs a fraction of a byte-at-a-time loop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/crc32";

/**
 * Checksums `bytes`, continuing from `previous` so a chunk's type and data can be fed
 * separately and end with the value one call over both gives.
 *
 * @example crc32(new TextEncoder().encode("123456789")) // 0xcbf43926
 */
export function crc32(bytes: Uint8Array, previous = 0): number {
	return platform.crc32(bytes, previous);
}
