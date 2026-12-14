/**
 * The contract every `#platform/decompress` variant meets. TypeScript checks each variant file
 * against it, so WOFF and WOFF2 decoding call one signature on every runtime and the tests can
 * name which variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import type { FontError } from "../font-error.js";

/**
 * One runtime's synchronous decompressors. Every variant answers the same bytes for a valid
 * stream and a `malformed` `FontError` for a corrupt one, so `parseFont` stays synchronous and
 * behaves the same wherever it runs.
 */
export interface DecompressPlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "node" | "web";
	/**
	 * Decodes a zlib stream, as WOFF stores each table, into exactly `size` bytes.
	 *
	 * @returns The bytes, or a `malformed` `FontError` for a corrupt stream, a preset
	 *   dictionary, a failed Adler-32 check or any other length
	 */
	inflate(data: Uint8Array, size: number): Result<Uint8Array, FontError>;
	/**
	 * Decodes a Brotli stream, as WOFF2 stores its table data.
	 *
	 * @param size - The exact decompressed size when the container records it; any other
	 *   length is then a failure.
	 * @returns The bytes, or a `malformed` `FontError` for a corrupt stream
	 */
	decompressBrotli(input: Uint8Array, size?: number): Result<Uint8Array, FontError>;
}
