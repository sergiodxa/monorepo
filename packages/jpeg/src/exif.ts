/**
 * Reads the orientation tag from an Exif `APP1` segment: the TIFF header, then the first
 * image file directory's entry 0x0112. Every offset is bounds-checked, so a malformed Exif
 * block reads as upright rather than failing the decode.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { JPEG } from "./jpeg.js";

/** The `Exif\0\0` identifier that opens the segment. */
const EXIF_HEADER = [0x45, 0x78, 0x69, 0x66, 0, 0];

/** The TIFF tag holding the orientation. */
const ORIENTATION_TAG = 0x0112;

/** TIFF's `SHORT` field type, the only one the orientation tag uses. */
const SHORT_TYPE = 3;

/**
 * The orientation in an `APP1` segment's payload, or undefined when it is not Exif or holds
 * no valid orientation.
 */
export function readOrientation(segment: Uint8Array): JPEG.Orientation | undefined {
	if (!EXIF_HEADER.every((byte, index) => segment[index] === byte)) return undefined;
	let tiff = segment.subarray(EXIF_HEADER.length);
	let little = tiff[0] === 0x49 && tiff[1] === 0x49;
	let big = tiff[0] === 0x4d && tiff[1] === 0x4d;
	if (!little && !big) return undefined;
	let view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
	if (tiff.length < 8 || view.getUint16(2, little) !== 42) return undefined;
	let directory = view.getUint32(4, little);
	if (directory + 2 > tiff.length) return undefined;
	let entries = view.getUint16(directory, little);
	for (let index = 0; index < entries; index++) {
		let entry = directory + 2 + index * 12;
		if (entry + 12 > tiff.length) return undefined;
		if (view.getUint16(entry, little) !== ORIENTATION_TAG) continue;
		if (view.getUint16(entry + 2, little) !== SHORT_TYPE) return undefined;
		let value = view.getUint16(entry + 8, little);
		return isOrientation(value) ? value : undefined;
	}
	return undefined;
}

/** Whether `value` is one of the eight orientations Exif defines. */
function isOrientation(value: number): value is JPEG.Orientation {
	return Number.isInteger(value) && value >= 1 && value <= 8;
}
