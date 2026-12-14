/**
 * Reads a WebP's header from its first chunks on the calling thread, the facts `decodeWebP`
 * reports before its first pixel: the `VP8 ` or `VP8L` bitstream header, or the `VP8X` canvas
 * with the metadata it has received, so a decode on a thread reports the same `info()`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "@sdxc/image";
import type { HeaderReader } from "@sdxc/image/thread";

import { checkMaxPixels } from "@sdxc/image";
import { isFailure } from "@sdxc/result";

import type { WebP } from "./webp.js";

import { FORMAT, MAX_PIXELS } from "./errors.js";
import { addMetadata, EXIF_FLAG, ICC_FLAG, XMP_FLAG } from "./metadata.js";
import { fourCC, isWebP, readCanvas, uint32 } from "./riff.js";
import { checkFrameSize } from "./vp8/decode.js";
import { FRAME_HEADER_SIZE, readFrameTag } from "./vp8/frame-tag.js";
import { readLosslessHeader } from "./vp8l/header.js";

/** Bytes a `VP8L` header takes: the signature and the packed size and alpha. */
const LOSSLESS_HEADER_SIZE = 5;

/** The status while the header has not fully arrived. */
const MORE: HeaderReader.Status<WebP.Image> = { status: "more" };

/** The status for a file the decoder reports itself: a bad header, or one over `maxPixels`. */
const INLINE: HeaderReader.Status<WebP.Image> = { status: "inline" };

/** One chunk's header: its tag, where its payload starts, its size and the next chunk. */
interface Chunk {
	tag: string;
	start: number;
	size: number;
	next: number;
}

/**
 * A header reader for one decode. An extended file whose Exif or XMP has not arrived with its
 * header, as when they follow the image in a stream, is left to the decoder, which adds them
 * to the header once the file ends.
 */
export function webpHeader(maxPixels: number): HeaderReader<WebP.Image> {
	let chunks: Uint8Array[] = [];
	return {
		push(chunk) {
			chunks.push(chunk);
			return readHeader(joined(chunks), maxPixels);
		},
	};
}

/** Every chunk so far as one array, the first one itself when it is alone. */
function joined(chunks: Uint8Array[]): Uint8Array {
	let [first] = chunks;
	if (chunks.length === 1 && first) return first;
	let length = 0;
	for (let chunk of chunks) length += chunk.length;
	let bytes = new Uint8Array(length);
	let offset = 0;
	for (let chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.length;
	}
	chunks.splice(0, chunks.length, bytes);
	return bytes;
}

/** Where the header read stands with `bytes`, the file's first bytes. */
function readHeader(bytes: Uint8Array, maxPixels: number): HeaderReader.Status<WebP.Image> {
	if (bytes.length < 12) return MORE;
	if (!isWebP(bytes)) return INLINE;
	let size = uint32(bytes, 4);
	if (size < 12) return INLINE;
	let limit = size + 8;
	let first = chunkAt(bytes, 12, limit);
	if (first === "more") return MORE;
	if (first === "inline") return INLINE;
	let { tag, start } = first;
	if (tag === "VP8 ") {
		if (first.size < FRAME_HEADER_SIZE) return INLINE;
		if (bytes.length < start + FRAME_HEADER_SIZE) return MORE;
		let frame = readFrameTag(bytes.subarray(start, start + FRAME_HEADER_SIZE));
		if (isFailure(frame) || checkFrameSize(frame.data)) return INLINE;
		let { width, height } = frame.data;
		return found({ format: FORMAT, width, height, alpha: false }, false, maxPixels);
	}
	if (tag === "VP8L") {
		if (first.size < LOSSLESS_HEADER_SIZE) return INLINE;
		if (bytes.length < start + LOSSLESS_HEADER_SIZE) return MORE;
		let header = readLosslessHeader(bytes.subarray(start, start + LOSSLESS_HEADER_SIZE));
		if (isFailure(header)) return INLINE;
		let { width, height, alpha } = header.data;
		if (width * height > MAX_PIXELS) return INLINE;
		return found({ format: FORMAT, width, height, alpha }, false, maxPixels);
	}
	if (tag === "VP8X") return readExtended(bytes, first, limit, maxPixels);
	return INLINE;
}

/**
 * The header of an extended file once its canvas, the `ICCP` chunk it declares and the Exif and
 * XMP it declares have arrived, read as `decodeWebP` reads them.
 */
function readExtended(
	bytes: Uint8Array,
	chunk: Chunk,
	limit: number,
	maxPixels: number,
): HeaderReader.Status<WebP.Image> {
	if (bytes.length < chunk.start + chunk.size) return MORE;
	let payload = bytes.subarray(chunk.start, chunk.start + chunk.size);
	let canvas = readCanvas(payload);
	if (isFailure(canvas)) return INLINE;
	let { width, height, alpha, animated } = canvas.data;
	let flags = payload[0] ?? 0;
	if (flags & ICC_FLAG) {
		let next = chunkAt(bytes, chunk.next, limit);
		if (next === "more") return MORE;
		if (next === "inline") return INLINE;
		if (next.tag === "ICCP" && bytes.length < next.start + next.size) return MORE;
	}
	let info: ImageInfo = { format: FORMAT, width, height, alpha };
	addMetadata(info, bytes, chunk.next, Math.min(bytes.length, limit));
	let wanted = (flags & EXIF_FLAG ? 1 : 0) + (flags & XMP_FLAG ? 1 : 0);
	let present = (info.metadata?.exif ? 1 : 0) + (info.metadata?.xmp ? 1 : 0);
	if (present < wanted) return INLINE;
	return found(info, animated, maxPixels);
}

/**
 * The chunk header at `offset`: `"more"` until it has arrived, `"inline"` for one that runs
 * past the RIFF size, which the decoder reports as truncated.
 */
function chunkAt(bytes: Uint8Array, offset: number, limit: number): Chunk | "more" | "inline" {
	if (offset + 8 > limit) return "inline";
	if (bytes.length < offset + 8) return "more";
	let size = uint32(bytes, offset + 4);
	if (offset + 8 + size > limit) return "inline";
	let tag = fourCC(bytes, offset);
	return { tag, start: offset + 8, size, next: offset + 8 + size + (size & 1) };
}

/** The header for `info`, or inline when its canvas exceeds `maxPixels`. */
function found(
	info: ImageInfo,
	animated: boolean,
	maxPixels: number,
): HeaderReader.Status<WebP.Image> {
	let { width, height } = info;
	if (isFailure(checkMaxPixels(FORMAT, width, height, maxPixels))) return INLINE;
	return {
		status: "header",
		info,
		image: () => ({ width, height, data: new Uint8ClampedArray(width * height * 4), animated }),
	};
}
