/**
 * CRC-32 as ZIP, PNG and gzip define it (IEEE 802.3, reflected polynomial `0xEDB88320`),
 * the checksum every ZIP entry records. Each runtime computes it with its fastest tool: zlib's
 * native checksum on Node and Bun, slicing-by-8 tables on workerd and in browsers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/crc32";

/**
 * Checksums `bytes`, continuing from `previous` so a caller can feed chunks one at a time
 * and end with the same value one call over the whole buffer gives.
 *
 * @param bytes - The data, or the next chunk of it
 * @param previous - The value the preceding chunks produced
 * @returns The unsigned 32-bit checksum
 * @example crc32(new TextEncoder().encode("123456789")) // 0xcbf43926
 * @example for (let chunk of chunks) running = crc32(chunk, running)
 */
export function crc32(bytes: Uint8Array, previous = 0): number {
	return platform.crc32(bytes, previous);
}
