/**
 * Whole-buffer zlib compression for the metadata chunks that hold zlib streams (`iCCP`, a
 * compressed `iTXt`), through the runtime's deflate and inflate streams.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/zlib";

import type { ZlibStream } from "./platform/types.js";

/** Compresses `bytes` into a zlib stream (the `"deflate"` format, header and Adler-32 included). */
export function deflate(bytes: Uint8Array): Promise<Uint8Array> {
	return transform(bytes, platform.deflate());
}

/**
 * Decompresses a zlib stream. Rejects when the stream is corrupt, ends early, carries a wrong
 * Adler-32 or has bytes past its end.
 */
export function inflate(bytes: Uint8Array): Promise<Uint8Array> {
	return transform(bytes, platform.inflate());
}

/**
 * Feeds `bytes` through `stream` and collects its output. The writer's own rejections are
 * observed so a failure surfaces once, through the readable side the caller awaits.
 */
async function transform(bytes: Uint8Array, stream: ZlibStream): Promise<Uint8Array> {
	let writer = stream.writable.getWriter();
	writer.write(bytes).catch(() => undefined);
	writer.close().catch(() => undefined);
	let buffer = await new Response(stream.readable).arrayBuffer();
	return new Uint8Array(buffer);
}
