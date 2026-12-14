/**
 * The `png` codec: PNG behind `@sdxc/image`'s contract, so a registry of codecs recognises,
 * sizes, decodes and encodes PNG the same way it does every other format. `sniff` and
 * `probe` read only the signature and the chunks before the first `IDAT`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { Header } from "./decode.js";
import type { PNG } from "./png.js";

import { SIGNATURE } from "./chunks.js";
import { crc32 } from "./crc.js";
import { decode, fitsTransparency, readHeader } from "./decode.js";
import { encode, FORMAT } from "./encode.js";

/**
 * Whether `bytes` start with the eight-byte PNG signature.
 *
 * @example sniff(await file.bytes()) // true for any PNG
 */
export function sniff(bytes: Uint8Array): boolean {
	if (bytes.length < SIGNATURE.length) return false;
	return SIGNATURE.every((byte, index) => bytes[index] === byte);
}

/**
 * Reads a PNG's dimensions and whether it carries alpha from `IHDR`, and from a valid
 * `tRNS` chunk for the color types that store transparency there. Only the chunks before the
 * first `IDAT` are read, so the first few hundred bytes of a download are enough; `IHDR`'s CRC
 * is checked, and an image too large for `decode` still reports its size.
 *
 * @param bytes - A PNG file, or its beginning up to the first `IDAT`
 * @returns The header's facts, or why they could not be read
 * @example let info = probe(bytes); if (isSuccess(info)) info.data.width
 */
export function probe(bytes: Uint8Array): Result<ImageInfo, ImageError> {
	if (
		bytes.length < SIGNATURE.length &&
		SIGNATURE.subarray(0, bytes.length).every((byte, index) => bytes[index] === byte)
	) {
		return failure(new ImageError("png", "truncated", "The file ends inside the PNG signature"));
	}
	if (!sniff(bytes)) {
		return failure(new ImageError("png", "format", "The bytes do not start with a PNG signature"));
	}
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let offset = SIGNATURE.length;
	let header: Header | undefined;
	let paletteBytes: number | undefined;
	while (offset + 8 <= bytes.length) {
		let length = view.getUint32(offset);
		let type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
		if (!header) {
			let end = offset + 12 + length;
			if (end > bytes.length) break;
			if (crc32(bytes.subarray(offset + 4, end - 4)) !== view.getUint32(end - 4)) {
				return failure(
					new ImageError("png", "corrupt", `The ${type} chunk's CRC does not match its data`),
				);
			}
			let read = readHeader({ type, data: bytes.subarray(offset + 8, end - 4) });
			if (isFailure(read)) return read;
			header = read.data;
		} else if (type === "PLTE") {
			paletteBytes = length;
		} else if (
			(type === "tRNS" && fitsTransparency(header.colorType, length, paletteBytes)) ||
			type === "IDAT" ||
			type === "IEND"
		) {
			let { width, height, colorType } = header;
			let alpha = colorType === 4 || colorType === 6 || type === "tRNS";
			return success({ format: "png", width, height, alpha });
		}
		offset += 12 + length;
	}
	return failure(new ImageError("png", "truncated", "The file ends before its first IDAT chunk"));
}

/**
 * PNG as an `@sdxc/image` codec: register it with `Images` to read PNG by content, or call
 * `png.encode` to write one with PNG's options checked.
 *
 * @example let images = new Images([png]);
 * @example let bytes = await png.encode(canvas.toImage(), { alpha: "keep" }).bytes();
 */
export const png: PNG.Codec = {
	format: FORMAT.format,
	mimeType: FORMAT.mimeType,
	extensions: ["png"],
	sniff,
	probe,
	decode,
	encode,
};
