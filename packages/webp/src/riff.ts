import type { ImageError } from "@sdxc/image";
/**
 * Reads the RIFF container around a WebP bitstream: the simple forms (a lone `VP8 ` or `VP8L`
 * chunk) and the extended form (`VP8X` with `ALPH`, `ANIM`/`ANMF` and metadata chunks), down
 * to the one frame `decode` draws. ICC, Exif, XMP and unknown chunks are read past.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { corrupt, MAX_PIXELS, notWebP, truncated, unsupported } from "./errors.js";

/** `VP8X` flag: the file is an animation. */
const ANIMATION_FLAG = 0x02;

/** `VP8X` flag: some image or frame carries alpha. */
const ALPHA_FLAG = 0x10;

/** One chunk: its four-character tag, payload, and where the next chunk starts. */
interface Chunk {
	tag: string;
	data: Uint8Array;
	next: number;
}

/** The canvas a `VP8X` chunk declares. */
export interface Canvas {
	width: number;
	height: number;
	/** Whether the header says some pixel carries alpha. */
	alpha: boolean;
}

/** The bitstream chunks of the frame to decode. */
export interface FrameChunks {
	/** A `VP8 ` (lossy) or `VP8L` (lossless) payload. */
	tag: "VP8 " | "VP8L";
	data: Uint8Array;
	/** The `ALPH` payload preceding a lossy bitstream, if any. */
	alpha: Uint8Array | undefined;
}

/** The container's facts and the frame `decode` draws. */
export interface Container {
	/** Canvas size from `VP8X`, or `undefined` for the simple forms, sized by the bitstream. */
	canvas: Canvas | undefined;
	animated: boolean;
	frame: FrameChunks;
	/** Where the frame sits on the canvas and the size `ANMF` declares for it. */
	placement: { x: number; y: number; width: number; height: number } | undefined;
}

/** A little-endian unsigned 24-bit integer. */
export function uint24(bytes: Uint8Array, offset: number): number {
	return (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8) | ((bytes[offset + 2] ?? 0) << 16);
}

/** A little-endian unsigned 32-bit integer. */
export function uint32(bytes: Uint8Array, offset: number): number {
	return (uint24(bytes, offset) + (bytes[offset + 3] ?? 0) * 0x1000000) >>> 0;
}

/** The four ASCII characters at `offset`. */
export function fourCC(bytes: Uint8Array, offset: number): string {
	return String.fromCharCode(...bytes.subarray(offset, offset + 4));
}

/** Whether `bytes` start with `RIFF`, a size, and `WEBP`. */
export function isWebP(bytes: Uint8Array): boolean {
	return bytes.length >= 12 && fourCC(bytes, 0) === "RIFF" && fourCC(bytes, 8) === "WEBP";
}

/**
 * Reads the chunk at `offset`, which must end by `end`. A missing pad byte after the last
 * chunk is tolerated, as encoders have written such files.
 */
function readChunk(bytes: Uint8Array, offset: number, end: number): Result<Chunk, ImageError> {
	if (offset + 8 > end) return failure(truncated(`chunk header at byte ${offset} is cut short`));
	let tag = fourCC(bytes, offset);
	let size = uint32(bytes, offset + 4);
	if (offset + 8 + size > end)
		return failure(truncated(`${tag} chunk declares ${size} bytes past the file's end`));
	let data = bytes.subarray(offset + 8, offset + 8 + size);
	return success({ tag, data, next: offset + 8 + size + (size & 1) });
}

/**
 * The RIFF payload's end: the declared size, which must fit in the file. Bytes after it are
 * ignored.
 */
function riffEnd(bytes: Uint8Array): Result<number, ImageError> {
	if (!isWebP(bytes)) return failure(notWebP());
	let size = uint32(bytes, 4);
	if (size < 12) return failure(corrupt(`RIFF size ${size} is too small for a WebP file`));
	if (size + 8 > bytes.length) {
		return failure(truncated(`RIFF declares ${size + 8} bytes but the file has ${bytes.length}`));
	}
	return success(size + 8);
}

/** Parses a WebP file down to the frame to decode. */
export function readContainer(bytes: Uint8Array): Result<Container, ImageError> {
	let end = riffEnd(bytes);
	if (isFailure(end)) return end;
	let first = readChunk(bytes, 12, end.data);
	if (isFailure(first)) return first;
	let { tag, data } = first.data;
	if (tag === "VP8 " || tag === "VP8L") {
		return success({
			canvas: undefined,
			animated: false,
			frame: { tag, data, alpha: undefined },
			placement: undefined,
		});
	}
	if (tag !== "VP8X") return failure(corrupt(`first chunk is "${tag}", not VP8, VP8L or VP8X`));
	return readExtended(bytes, data, first.data.next, end.data);
}

/** The canvas a `VP8X` payload declares. */
export function readCanvas(data: Uint8Array): Result<Canvas & { animated: boolean }, ImageError> {
	if (data.length < 10) return failure(corrupt("VP8X chunk is shorter than 10 bytes"));
	let flags = data[0] ?? 0;
	let width = uint24(data, 4) + 1;
	let height = uint24(data, 7) + 1;
	if (width * height > MAX_PIXELS)
		return failure(unsupported(`${width}×${height} canvas exceeds ${MAX_PIXELS} pixels`));
	return success({
		width,
		height,
		alpha: (flags & ALPHA_FLAG) !== 0,
		animated: (flags & ANIMATION_FLAG) !== 0,
	});
}

/** Reads the chunks after `VP8X`: the still image, or the first `ANMF` of an animation. */
function readExtended(
	bytes: Uint8Array,
	header: Uint8Array,
	start: number,
	end: number,
): Result<Container, ImageError> {
	let canvas = readCanvas(header);
	if (isFailure(canvas)) return canvas;
	let { animated, ...size } = canvas.data;
	if (animated) {
		let frame = findChunk(bytes, start, end, "ANMF");
		if (isFailure(frame)) return frame;
		return readAnimationFrame(frame.data, size);
	}
	let frame = readFrameChunks(bytes, start, end);
	if (isFailure(frame)) return frame;
	return success({ canvas: size, animated: false, frame: frame.data, placement: undefined });
}

/** The payload of the first chunk tagged `tag` between `start` and `end`. */
function findChunk(
	bytes: Uint8Array,
	start: number,
	end: number,
	tag: string,
): Result<Uint8Array, ImageError> {
	let offset = start;
	while (offset < end) {
		let chunk = readChunk(bytes, offset, end);
		if (isFailure(chunk)) return chunk;
		if (chunk.data.tag === tag) return success(chunk.data.data);
		offset = chunk.data.next;
	}
	return failure(corrupt(`animated WebP has no ${tag} chunk`));
}

/** The first `ALPH` and the `VP8 ` or `VP8L` chunk between `start` and `end`. */
function readFrameChunks(
	bytes: Uint8Array,
	start: number,
	end: number,
): Result<FrameChunks, ImageError> {
	let offset = start;
	let alpha: Uint8Array | undefined;
	while (offset < end) {
		let chunk = readChunk(bytes, offset, end);
		if (isFailure(chunk)) return chunk;
		let { tag, data, next } = chunk.data;
		if (tag === "VP8 " || tag === "VP8L") return success({ tag, data, alpha });
		if (tag === "ALPH" && !alpha) alpha = data;
		offset = next;
	}
	return failure(corrupt("WebP has no VP8 or VP8L image chunk"));
}

/** Reads an `ANMF` payload: its placement on the canvas, then its frame's chunks. */
function readAnimationFrame(data: Uint8Array, canvas: Canvas): Result<Container, ImageError> {
	if (data.length < 16) return failure(corrupt("ANMF chunk is shorter than 16 bytes"));
	let placement = {
		x: uint24(data, 0) * 2,
		y: uint24(data, 3) * 2,
		width: uint24(data, 6) + 1,
		height: uint24(data, 9) + 1,
	};
	if (
		placement.x + placement.width > canvas.width ||
		placement.y + placement.height > canvas.height
	) {
		return failure(corrupt("ANMF frame extends past the canvas"));
	}
	let frame = readFrameChunks(data, 16, data.length);
	if (isFailure(frame)) return frame;
	return success({ canvas, animated: true, frame: frame.data, placement });
}
