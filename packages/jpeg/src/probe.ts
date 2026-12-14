/**
 * Reads a JPEG's frame header without decoding a scan: dimensions, component count,
 * progression, precision and whether an Adobe `APP14` segment marks CMYK as inverted, by
 * skipping every segment before the first scan by its length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { success } from "@sdxc/result";

import type { JPEG } from "./jpeg.js";

import { fail } from "./error.js";
import { isFrameMarker, parseFrameType, readFrameHeader } from "./frame.js";
import { END_OF_IMAGE, START_OF_SCAN, readSegment } from "./markers.js";
import { sniff } from "./sniff.js";

/**
 * The frame header's facts; `alpha` is always false. A frame `decode` refuses (arithmetic,
 * lossless, hierarchical or 12-bit) fails as `"unsupported"`, naming the feature.
 *
 * @example let info = probe(bytes); if (isSuccess(info)) info.data.width
 */
export function probe(bytes: Uint8Array): Result<JPEG.Info, ImageError> {
	if (!sniff(bytes)) return fail("format", "The bytes do not start with the JPEG SOI marker");
	let position = 2;
	let adobe = false;
	let info: JPEG.Info | undefined;
	while (position < bytes.length) {
		let segment = readSegment(bytes, position);
		if (segment.status === "failure") return info ? success(info) : segment;
		let { marker, payload, end } = segment.data;
		if (marker === 0xee && String.fromCharCode(...payload.subarray(0, 5)) === "Adobe") adobe = true;
		if (info) info.adobe = adobe;
		if (marker === START_OF_SCAN || marker === END_OF_IMAGE) break;
		if (isFrameMarker(marker) && !info) {
			let read = readFrame(marker, payload, adobe);
			if (read.status === "failure") return read;
			info = read.data;
		}
		position = end;
	}
	if (info) return success(info);
	if (position >= bytes.length)
		return fail("truncated", "The file ends before its SOF frame header");
	return fail("corrupt", "No SOF frame header precedes the first scan");
}

/** The facts of one `SOFn` payload, refusing frames `decode` cannot read. */
function readFrame(
	marker: number,
	payload: Uint8Array,
	adobe: boolean,
): Result<JPEG.Info, ImageError> {
	let header = readFrameHeader(payload);
	if (header.status === "failure") return header;
	let type = parseFrameType(marker, payload);
	if (type.status === "failure") return type;
	let { width, height, componentCount } = header.data;
	return success({
		format: "jpeg",
		width,
		height,
		alpha: false,
		components: componentCount,
		adobe,
		progressive: marker === 0xc2,
		precision: payload[0] ?? 0,
	});
}
