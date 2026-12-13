/**
 * Reads a baseline or progressive Huffman-coded JPEG into straight RGBA, driving the resumable
 * decoder over bytes that have all arrived and writing each row of MCUs into the image as soon
 * as it is final. Every failure is an `ImageError` value; nothing throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { success } from "@sdxc/result";

import type { JPEG } from "./jpeg.js";

import { Decoder } from "./decoder.js";
import { fail } from "./error.js";
import { sniff } from "./markers.js";

/**
 * The image's pixels as stored, with its Exif orientation. Arithmetic-coded, lossless,
 * hierarchical and 12-bit files fail as `"unsupported"`; a bad marker, table or Huffman code
 * as `"corrupt"`; a file cut short as `"truncated"`.
 *
 * @example let photo = await decode(bytes); if (isSuccess(photo)) photo.data.orientation;
 */
export async function decode(bytes: Uint8Array): Promise<Result<JPEG.Image, ImageError>> {
	return decodeBytes(bytes);
}

/** The synchronous decode behind {@link decode}. */
function decodeBytes(bytes: Uint8Array): Result<JPEG.Image, ImageError> {
	if (!sniff(bytes)) return fail("format", "The bytes do not start with the JPEG SOI marker");
	let decoder = new Decoder(bytes, true);
	let data: Uint8ClampedArray | undefined;
	let data32: Uint32Array | undefined;
	for (;;) {
		let step = decoder.step();
		if (step.status === "failure") return step;
		if (step.data === "header" && decoder.frame) {
			data = new Uint8ClampedArray(decoder.frame.width * decoder.frame.height * 4);
			data32 = new Uint32Array(data.buffer);
		}
		if (data && data32) {
			while (decoder.written < decoder.ready) {
				decoder.write(data, data32, 0);
			}
		}
		if (step.data === "done") break;
	}
	let frame = decoder.frame;
	if (!frame || !data) return fail("corrupt", "The image has no SOF frame header");
	return success({
		width: frame.width,
		height: frame.height,
		data,
		orientation: decoder.orientation ?? 1,
	});
}
