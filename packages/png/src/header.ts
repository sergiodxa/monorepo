/**
 * The PNG header rules `decode` and `probe` share: validating `IHDR`, which `tRNS` lengths a
 * color type allows, and the `ImageInfo` a header reports. Kept apart from the decoder so a
 * header read loads none of the inflate and unfilter work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { failure, success } from "@sdxc/result";

import type { Chunk } from "./chunks.js";
import type { Palette } from "./pixels.js";

/** The bit depths each color type allows, keyed by color type. */
const BIT_DEPTHS: Record<number, number[]> = {
	0: [1, 2, 4, 8, 16],
	2: [8, 16],
	3: [1, 2, 4, 8],
	4: [8, 16],
	6: [8, 16],
};

/** The `IHDR` fields decoding depends on. */
export interface Header {
	width: number;
	height: number;
	bitDepth: number;
	colorType: number;
	interlaced: boolean;
}

/**
 * Whether a `tRNS` chunk of `length` bytes is valid for `colorType`: one 16-bit gray key, one
 * 16-bit RGB key, or one alpha byte for each of 1 up to every entry of the `PLTE` before it.
 */
export function fitsTransparency(
	colorType: number,
	length: number,
	paletteBytes: number | undefined,
): boolean {
	if (colorType === 0) return length === 2;
	if (colorType === 2) return length === 6;
	if (colorType === 3)
		return paletteBytes !== undefined && length > 0 && length * 3 <= paletteBytes;
	return false;
}

/** The facts `ImageInfo` reports for a header: alpha from the color type or a `tRNS` chunk. */
export function infoOf(header: Header, palette: Palette): ImageInfo {
	let { width, height, colorType } = header;
	let alpha = colorType === 4 || colorType === 6 || palette.transparency !== undefined;
	return { format: "png", width, height, alpha };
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
