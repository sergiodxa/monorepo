/**
 * Walks a JPEG's marker segments: finds each marker past any fill bytes, reads its length and
 * hands back its payload, with every offset checked against the end of the file. `decode`
 * and `probe` share it, so both refuse the same malformed layouts the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { success } from "@sdxc/result";

import { fail } from "./error.js";

/** `EOI`, the marker that ends the image. */
export const END_OF_IMAGE = 0xd9;
/** `SOS`, the marker whose segment entropy-coded data follows. */
export const START_OF_SCAN = 0xda;

/** One marker and, for markers that carry one, its payload without the length field. */
export interface Segment {
	marker: number;
	payload: Uint8Array;
	/** The offset just past the segment. */
	end: number;
}

/** Whether `bytes` start with the SOI marker and the first byte of another. */
export function sniff(bytes: Uint8Array): boolean {
	return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

/** Markers that stand alone, with no length or payload: `RSTn`, `SOI`, `EOI` and `TEM`. */
function isStandalone(marker: number): boolean {
	return (marker >= 0xd0 && marker <= 0xd9) || marker === 0x01;
}

/**
 * The segment at or after `position`. Bytes before the marker are skipped, as libjpeg skips
 * them; the end of the file before any marker fails as `"truncated"`.
 */
export function readSegment(bytes: Uint8Array, position: number): Result<Segment, ImageError> {
	let at = position;
	while (
		at + 1 < bytes.length &&
		(bytes[at] !== 0xff || bytes[at + 1] === 0xff || bytes[at + 1] === 0)
	)
		at += 1;
	if (at + 1 >= bytes.length) return fail("truncated", "The file ends before its EOI marker");
	let marker = bytes[at + 1] ?? 0;
	if (isStandalone(marker))
		return success({ marker, payload: bytes.subarray(at + 2, at + 2), end: at + 2 });
	if (marker < 0xc0) return fail("corrupt", `Reserved marker FF${hex(marker)} at offset ${at}`);
	if (at + 4 > bytes.length)
		return fail("truncated", `The file ends inside the FF${hex(marker)} segment`);
	let length = ((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0);
	if (length < 2)
		return fail("corrupt", `The FF${hex(marker)} segment declares a length of ${length}`);
	let end = at + 2 + length;
	if (end > bytes.length)
		return fail("truncated", `The file ends inside the FF${hex(marker)} segment`);
	return success({ marker, payload: bytes.subarray(at + 4, end), end });
}

/** A marker code as two uppercase hex digits, as T.81 writes them. */
export function hex(marker: number): string {
	return marker.toString(16).toUpperCase().padStart(2, "0");
}
