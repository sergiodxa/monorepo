/**
 * The contracts every `#platform/zlib` and `#platform/crc32` variant meets. TypeScript checks
 * each variant file against them, so the runtime-specific implementations keep one signature
 * and the tests can name which variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A runtime's name for the variant file it resolved, which the per-variant tests assert. */
export type PlatformVariant = "bun" | "node" | "web";

/**
 * A compressor or inflater as a pair of streams: bytes written to `writable` come out of
 * `readable` transformed. A write's `ready` waits while unread output piles up, and the
 * readable ends only after the writable is closed.
 */
export interface ZlibStream {
	readable: ReadableStream<Uint8Array>;
	writable: WritableStream<Uint8Array>;
}

/** What both directions take. */
export interface ZlibOptions {
	/**
	 * Raw deflate data, with no zlib header or Adler-32 trailer.
	 *
	 * @default false
	 */
	raw?: boolean;
	/** Stops the work: both sides fail with the signal's reason, and the native work ends. */
	signal?: AbortSignal;
}

/** How hard a compressor works, where the runtime lets a caller choose. */
export interface DeflateOptions extends ZlibOptions {
	/**
	 * zlib's level, 1 (fastest) to 9 (smallest). Runtimes compressing through
	 * `CompressionStream` use their own default.
	 *
	 * @default 6
	 */
	level?: number;
}

/**
 * One runtime's deflate and inflate. Every variant inflates a valid stream to the same bytes,
 * and fails on a corrupt one, a wrong Adler-32, a stream cut short and bytes past its end;
 * compressed bytes may differ between variants, and each inflates what the others write.
 */
export interface ZlibPlatform {
	variant: PlatformVariant;
	/** A compressor writing a zlib stream, or raw deflate data with `raw`. */
	deflate: (options?: DeflateOptions) => ZlibStream;
	/** An inflater reading a zlib stream, or raw deflate data with `raw`. */
	inflate: (options?: ZlibOptions) => ZlibStream;
}

/** One runtime's CRC-32, answering exactly what every other variant answers for the same bytes. */
export interface Crc32Platform {
	variant: PlatformVariant;
	/**
	 * Checksums `bytes`, continuing from `previous` (0 for the first chunk).
	 *
	 * @returns The unsigned 32-bit checksum
	 */
	crc32(bytes: Uint8Array, previous: number): number;
}
