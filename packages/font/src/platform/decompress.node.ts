/**
 * The decompressors through `node:zlib`, the variant Node and Bun resolve: zlib's synchronous
 * native calls keep `parseFont` synchronous and decode 3–6 times faster than the TypeScript
 * decoders. Every native error becomes the `malformed` `FontError` those decoders answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { brotliDecompressSync, inflateSync } from "node:zlib";

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import { FontError } from "../font-error.js";

import type { DecompressPlatform } from "./types.js";

/**
 * Checks the zlib header before inflating, so a stream that is not zlib or needs a preset
 * dictionary fails with the same message the TypeScript decoder gives; zlib checks the rest,
 * Adler-32 included, and `maxOutputLength` stops a stream that would outgrow `size`.
 */
function inflate(data: Uint8Array, size: number): Result<Uint8Array, FontError> {
	let method = data[0] ?? 0;
	let flags = data[1] ?? 0;
	if (data.length < 6 || (method & 0x0f) !== 8 || (method * 256 + flags) % 31 !== 0) {
		return corrupt("The zlib header is invalid.");
	}
	if (flags & 0x20) return corrupt("The zlib stream needs a preset dictionary.");
	let output = wrap(() => inflateSync(data, { maxOutputLength: Math.max(size, 1) }));
	if (isFailure(output) || output.data.length !== size) {
		return corrupt("The compressed data is corrupt.");
	}
	return success(bytes(output.data));
}

/** Decodes with zlib's Brotli decoder, bounded by `size` when the container records it. */
function decompressBrotli(input: Uint8Array, size?: number): Result<Uint8Array, FontError> {
	let output = wrap(() =>
		brotliDecompressSync(
			input,
			size === undefined ? undefined : { maxOutputLength: Math.max(size, 1) },
		),
	);
	if (isFailure(output)) {
		return failure(
			new FontError("malformed", `The Brotli stream is corrupt: ${output.error.message}.`),
		);
	}
	if (size !== undefined && output.data.length !== size) {
		return failure(
			new FontError(
				"malformed",
				`The Brotli stream is corrupt: it decodes to ${output.data.length} bytes, not ${size}.`,
			),
		);
	}
	return success(bytes(output.data));
}

/** A plain `Uint8Array` over a `Buffer`'s bytes, so callers see the type every variant returns. */
function bytes(buffer: Buffer): Uint8Array {
	return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
}

/** A `malformed` failure for corrupt compressed data. */
function corrupt(message: string): Result<never, FontError> {
	return failure(new FontError("malformed", message));
}

/** zlib's native decoders. */
export default { variant: "node", inflate, decompressBrotli } satisfies DecompressPlatform;
