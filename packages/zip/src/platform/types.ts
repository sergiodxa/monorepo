/**
 * The contract every `#platform/crc32` variant meets. TypeScript checks each variant file
 * against it, so the runtime-specific implementations keep one signature and the tests can
 * name which variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One runtime's CRC-32, answering exactly what every other variant answers for the same bytes. */
export interface Crc32Platform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "node" | "web";
	/**
	 * Checksums `bytes`, continuing from `previous` (0 for the first chunk).
	 *
	 * @returns The unsigned 32-bit checksum
	 */
	crc32(bytes: Uint8Array, previous: number): number;
}
