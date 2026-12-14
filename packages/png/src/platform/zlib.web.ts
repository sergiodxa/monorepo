/**
 * Deflate and inflate through `CompressionStream` and `DecompressionStream`, the variant
 * workerd, browsers and any other runtime resolve: every one of them ships both, so the package
 * carries no deflate implementation of its own. The level is the runtime's default.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DeflateOptions, ZlibOptions, ZlibPlatform, ZlibStream } from "./types.js";

/** A compressor at the runtime's default level. */
function deflate(options: DeflateOptions = {}): ZlibStream {
	return abortable(new CompressionStream(options.raw ? "deflate-raw" : "deflate"), options.signal);
}

/** An inflater, which fails on bytes past the end of the stream. */
function inflate(options: ZlibOptions = {}): ZlibStream {
	return abortable(
		new DecompressionStream(options.raw ? "deflate-raw" : "deflate"),
		options.signal,
	);
}

/**
 * `stream` with its output piped through a pass-through that `signal` aborts: the abort
 * cancels the transform, which fails its writable side, and fails the readable the caller holds
 * with the signal's reason, even after the input closed.
 */
function abortable(stream: GenericTransformStream, signal: AbortSignal | undefined): ZlibStream {
	let readable = stream.readable as ReadableStream<Uint8Array>;
	let writable = stream.writable as WritableStream<Uint8Array>;
	if (!signal) return { readable, writable };
	let output = new TransformStream<Uint8Array, Uint8Array>();
	readable.pipeTo(output.writable, { signal }).catch(() => undefined);
	return { readable: output.readable, writable };
}

/** The platform's compression streams. */
export default { variant: "web", deflate, inflate } satisfies ZlibPlatform;
