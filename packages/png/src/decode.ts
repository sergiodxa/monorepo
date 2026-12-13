/**
 * Reads any valid PNG into an `Image`: every color type at every bit depth the
 * specification allows, palettes with `tRNS` transparency, 16-bit samples and Adam7
 * interlacing, all expanded to 8-bit straight RGBA. Ancillary chunks are read past.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { Chunk } from "./chunks.js";
import type { Palette, RowWriter, Target } from "./pixels.js";

import { readChunks } from "./chunks.js";
import { unfilterRow } from "./filters.js";
import { CHANNELS, rowWriter, target } from "./pixels.js";
import { inflate } from "./zlib.js";

/** The bit depths each color type allows, keyed by color type. */
const BIT_DEPTHS: Record<number, number[]> = {
	0: [1, 2, 4, 8, 16],
	2: [8, 16],
	3: [1, 2, 4, 8],
	4: [8, 16],
	6: [8, 16],
};

/**
 * The seven Adam7 passes as `[x0, y0, dx, dy]`: pass pixels sit at `(x0 + i * dx, y0 + j * dy)`.
 * A non-interlaced image is the single pass `[0, 0, 1, 1]`.
 */
const ADAM7_PASSES = [
	[0, 0, 8, 8],
	[4, 0, 8, 8],
	[0, 4, 4, 8],
	[2, 0, 4, 4],
	[0, 2, 2, 4],
	[1, 0, 2, 2],
	[0, 1, 1, 2],
] as const;

/** The largest RGBA buffer `decode` allocates, so a forged header cannot exhaust memory. */
const MAX_PIXELS = 2 ** 28;

/** The `IHDR` fields decoding depends on. */
export interface Header {
	width: number;
	height: number;
	bitDepth: number;
	colorType: number;
	interlaced: boolean;
}

/**
 * Decodes PNG bytes into straight 8-bit RGBA. Never rejects: every way a file can be wrong
 * comes back as an `ImageError` whose `code` names it. A 16-bit sample is rounded to 8 bits, and
 * pixels outside a palette's range read as opaque black.
 *
 * @param bytes - A complete PNG file
 * @returns The image, or the reason it could not be read
 * @example let result = await decode(bytes); if (isSuccess(result)) result.data.width
 */
export async function decode(bytes: Uint8Array): Promise<Result<Image, ImageError>> {
	let chunks = readChunks(bytes);
	if (isFailure(chunks)) return chunks;

	let header = readHeader(chunks.data[0]);
	if (isFailure(header)) return header;
	let { width, height } = header.data;
	if (width * height > MAX_PIXELS) {
		let message = `A ${width}×${height} image is too large to decode`;
		return failure(new ImageError("png", "unsupported", message));
	}

	let palette = readPalette(header.data, chunks.data);
	if (isFailure(palette)) return palette;

	let compressed = joinData(chunks.data);
	if (isFailure(compressed)) return compressed;

	let inflated = await wrap(() => inflate(compressed.data));
	if (isFailure(inflated)) {
		let cause = inflated.error;
		return failure(
			new ImageError("png", "corrupt", "The IDAT data is not a valid zlib stream", { cause }),
		);
	}

	let data = new Uint8ClampedArray(width * height * 4);
	let pixels = target(data);
	let write = rowWriter(header.data, palette.data);
	let offset = 0;
	let passes = header.data.interlaced ? ADAM7_PASSES : ([[0, 0, 1, 1]] as const);
	for (let [x0, y0, dx, dy] of passes) {
		let pass = {
			x0,
			y0,
			dx,
			dy,
			width: Math.ceil(Math.max(0, width - x0) / dx),
			height: Math.ceil(Math.max(0, height - y0) / dy),
		};
		if (pass.width === 0 || pass.height === 0) continue;
		let read = readPass(header.data, write, inflated.data, offset, pass, pixels);
		if (isFailure(read)) return read;
		offset = read.data;
	}
	return success({ width, height, data });
}

/**
 * Validates the `IHDR` chunk, which must come first, against the combinations PNG allows.
 * The size is left to the caller, so a probe reports dimensions `decode` refuses to allocate.
 */
export function readHeader(chunk: Chunk | undefined): Result<Header, ImageError> {
	if (chunk?.type !== "IHDR" || chunk.data.length !== 13) {
		return failure(new ImageError("png", "corrupt", "The first chunk is not a 13-byte IHDR"));
	}
	let view = new DataView(chunk.data.buffer, chunk.data.byteOffset, 13);
	let [bitDepth = 0, colorType = 0, compression, filter, interlace] = chunk.data.subarray(8);
	let header: Header = {
		width: view.getUint32(0),
		height: view.getUint32(4),
		bitDepth,
		colorType,
		interlaced: interlace === 1,
	};
	if (
		header.width === 0 ||
		header.height === 0 ||
		header.width > 2 ** 31 - 1 ||
		header.height > 2 ** 31 - 1
	) {
		return failure(
			new ImageError("png", "corrupt", `IHDR declares a ${header.width}×${header.height} image`),
		);
	}
	if (!BIT_DEPTHS[colorType]?.includes(bitDepth)) {
		return failure(
			new ImageError(
				"png",
				"corrupt",
				`IHDR pairs color type ${colorType} with bit depth ${bitDepth}`,
			),
		);
	}
	if (compression !== 0 || filter !== 0 || (interlace !== 0 && interlace !== 1)) {
		return failure(
			new ImageError(
				"png",
				"unsupported",
				"IHDR names an unknown compression, filter or interlace method",
			),
		);
	}
	return success(header);
}

/**
 * Reads `PLTE` and `tRNS`, refusing an unknown critical chunk on the way. A palette image
 * needs a `PLTE` of 1–256 entries; other color types may carry one as a hint, which is ignored.
 */
function readPalette(header: Header, chunks: Chunk[]): Result<Palette, ImageError> {
	let palette: Palette = { colors: undefined, transparency: undefined };
	for (let chunk of chunks.slice(1)) {
		if (chunk.type === "IHDR")
			return failure(new ImageError("png", "corrupt", "The file holds a second IHDR"));
		if (chunk.type === "PLTE") {
			if (chunk.data.length === 0 || chunk.data.length > 768 || chunk.data.length % 3 !== 0) {
				return failure(new ImageError("png", "corrupt", `PLTE holds ${chunk.data.length} bytes`));
			}
			palette.colors = chunk.data;
		} else if (chunk.type === "tRNS") {
			palette.transparency = chunk.data;
		} else if (isCritical(chunk.type) && chunk.type !== "IDAT" && chunk.type !== "IEND") {
			return failure(
				new ImageError("png", "unsupported", `The critical chunk ${chunk.type} is unknown`),
			);
		}
	}
	if (header.colorType === 3 && !palette.colors) {
		return failure(new ImageError("png", "corrupt", "A palette image has no PLTE chunk"));
	}
	return success(palette);
}

/** Whether a decoder must understand a chunk to read the image: its first letter is uppercase. */
function isCritical(type: string): boolean {
	return (type.charCodeAt(0) & 0x20) === 0;
}

/** Concatenates every `IDAT` payload, the one zlib stream they split between them. */
function joinData(chunks: Chunk[]): Result<Uint8Array, ImageError> {
	let parts = chunks.filter((chunk) => chunk.type === "IDAT");
	if (parts.length === 0)
		return failure(new ImageError("png", "truncated", "The file has no IDAT chunk"));
	let bytes = new Uint8Array(parts.reduce((total, part) => total + part.data.length, 0));
	let offset = 0;
	for (let part of parts) {
		bytes.set(part.data, offset);
		offset += part.data.length;
	}
	return success(bytes);
}

/** One reduced image: its size and where its pixels land in the full image. */
interface Pass {
	x0: number;
	y0: number;
	dx: number;
	dy: number;
	width: number;
	height: number;
}

/**
 * Unfilters one pass starting at `offset` in the inflated data and writes its pixels into
 * `out` through `write`. Returns the offset where the next pass begins.
 */
function readPass(
	header: Header,
	write: RowWriter,
	inflated: Uint8Array,
	offset: number,
	pass: Pass,
	out: Target,
): Result<number, ImageError> {
	let channels = CHANNELS[header.colorType] ?? 1;
	let bpp = Math.max(1, (channels * header.bitDepth) >> 3);
	let stride = Math.ceil((pass.width * channels * header.bitDepth) / 8);
	if (offset + (stride + 1) * pass.height > inflated.length) {
		return failure(
			new ImageError("png", "truncated", "The image data ends before its last scanline"),
		);
	}
	let previous: Uint8Array | undefined;
	for (let j = 0; j < pass.height; j++) {
		let start = offset + j * (stride + 1);
		let type = inflated[start] ?? 0;
		let row = inflated.subarray(start + 1, start + 1 + stride);
		if (!unfilterRow(type, row, previous, bpp)) {
			return failure(
				new ImageError("png", "unsupported", `Scanline ${j} uses unknown filter type ${type}`),
			);
		}
		let y = pass.y0 + j * pass.dy;
		write(row, out, y * header.width + pass.x0, pass.width, pass.dx);
		previous = row;
	}
	return success(offset + (stride + 1) * pass.height);
}
