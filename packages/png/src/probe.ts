/**
 * The `@sdxc/png/probe` entry point: a PNG's size and alpha from the chunks before the first
 * `IDAT`, so a caller that sizes images from the first bytes of a download loads no encoder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { Header } from "./decode.js";

import { SIGNATURE } from "./chunks.js";
import { fitsTransparency, readHeader } from "./decode.js";
import { sniff } from "./sniff.js";

/**
 * Reads a PNG's dimensions and whether it carries alpha from `IHDR`, and from a valid
 * `tRNS` chunk for the color types that store transparency there. Only the chunks before the
 * first `IDAT` are read, so the first few hundred bytes of a download are enough. CRCs go
 * unchecked, as in `decode`, and an image too large for `decode` still reports its size.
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
