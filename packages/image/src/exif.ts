/**
 * A small TIFF reader for Exif blocks: the orientation from the first directory, a copy with
 * a new orientation, and a copy without the GPS directory. Every offset is bounds-checked, so
 * a malformed block reads as absent instead of failing the decode or encode that carries it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "./image.js";

/** The `Exif\0\0` identifier JPEG's `APP1` segment and some WebP writers put before the TIFF. */
const EXIF_PREFIX = [0x45, 0x78, 0x69, 0x66, 0, 0];

/** The tag in the first directory holding the orientation. */
const ORIENTATION_TAG = 0x0112;

/** The tag in the first directory pointing at the GPS directory. */
const GPS_TAG = 0x8825;

/** Bytes per value of each TIFF field type, by type number. */
const TYPE_SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4];

/** The most directory entries read, bounding the work a forged count causes. */
const MAX_ENTRIES = 1024;

/** A TIFF structure's bytes, byte order and first directory. */
interface Tiff {
	bytes: Uint8Array;
	view: DataView;
	little: boolean;
	/** The offset of the first directory's entry count. */
	directory: number;
	entries: number;
}

/**
 * The TIFF structure inside `exif`, dropping an `Exif\0\0` prefix, or `undefined` when no
 * structure is there; the result views `exif`'s memory.
 */
export function exifTiff(exif: Uint8Array): Uint8Array | undefined {
	let tiff = EXIF_PREFIX.every((byte, index) => exif[index] === byte)
		? exif.subarray(EXIF_PREFIX.length)
		: exif;
	return openTiff(tiff) ? tiff : undefined;
}

/**
 * The orientation the first directory's tag 0x0112 holds, in either byte order and with or
 * without an `Exif\0\0` prefix; `undefined` when the block is malformed or holds none.
 *
 * @example let orientation = readExifOrientation(info.metadata.exif) ?? 1;
 */
export function readExifOrientation(exif: Uint8Array): ImageInfo.Orientation | undefined {
	let bytes = exifTiff(exif);
	let tiff = bytes && openTiff(bytes);
	if (!tiff) return undefined;
	let entry = findEntry(tiff, ORIENTATION_TAG);
	if (entry === undefined || tiff.view.getUint16(entry + 2, tiff.little) !== 3) return undefined;
	let value = tiff.view.getUint16(entry + 8, tiff.little);
	return isOrientation(value) ? value : undefined;
}

/**
 * A copy of `exif` whose orientation tag holds `orientation`, for pixels a transform turned
 * upright; a block with no orientation tag is copied as it is, a malformed one is `undefined`.
 */
export function withExifOrientation(
	exif: Uint8Array,
	orientation: ImageInfo.Orientation,
): Uint8Array | undefined {
	let copy = exif.slice();
	let tiff = openTiff(copy);
	if (!tiff) return undefined;
	let entry = findEntry(tiff, ORIENTATION_TAG);
	if (entry !== undefined && tiff.view.getUint16(entry + 2, tiff.little) === 3) {
		tiff.view.setUint16(entry + 8, orientation, tiff.little);
	}
	return copy;
}

/**
 * A copy of `exif` with the GPS pointer taken out of the first directory and the GPS
 * directory and its values zeroed, so no location survives in the bytes. `undefined` when
 * the block is malformed, since then no part of it can be shown to be free of location.
 */
export function withoutExifGPS(exif: Uint8Array): Uint8Array | undefined {
	let copy = exif.slice();
	let tiff = openTiff(copy);
	if (!tiff) return undefined;
	let entry = findEntry(tiff, GPS_TAG);
	if (entry === undefined) return copy;
	let gps = tiff.view.getUint32(entry + 8, tiff.little);
	if (!clearDirectory(tiff, gps)) return undefined;
	let end = tiff.directory + 2 + tiff.entries * 12 + 4;
	if (end > copy.length) return undefined;
	copy.copyWithin(entry, entry + 12, end);
	copy.fill(0, end - 12, end);
	tiff.view.setUint16(tiff.directory, tiff.entries - 1, tiff.little);
	return copy;
}

/**
 * The metadata an encoder writes for `metadata: "keep"`: the ICC profile when it describes
 * RGB pixels, and the Exif without its GPS directory; a block that cannot be kept is left out.
 *
 * @param info - The source's header, whose `metadata` describes its pixels as they are
 */
export function keptMetadata(info: ImageInfo): { icc?: Uint8Array; exif?: Uint8Array } {
	let kept: { icc?: Uint8Array; exif?: Uint8Array } = {};
	let { icc, exif } = info.metadata ?? {};
	if (icc && icc.length >= 132 && String.fromCharCode(...icc.subarray(16, 20)) === "RGB ") {
		kept.icc = icc;
	}
	let tiff = exif && exifTiff(exif);
	let clean = tiff && withoutExifGPS(tiff);
	if (clean) kept.exif = clean;
	return kept;
}

/** The byte order and first directory of the TIFF at the start of `bytes`, when they check out. */
function openTiff(bytes: Uint8Array): Tiff | undefined {
	if (bytes.length < 8) return undefined;
	let little = bytes[0] === 0x49 && bytes[1] === 0x49;
	let big = bytes[0] === 0x4d && bytes[1] === 0x4d;
	if (!little && !big) return undefined;
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	if (view.getUint16(2, little) !== 42) return undefined;
	let directory = view.getUint32(4, little);
	if (directory < 8 || directory + 2 > bytes.length) return undefined;
	let entries = view.getUint16(directory, little);
	if (entries > MAX_ENTRIES || directory + 2 + entries * 12 > bytes.length) return undefined;
	return { bytes, view, little, directory, entries };
}

/** The offset of the first directory's entry tagged `tag`. */
function findEntry(tiff: Tiff, tag: number): number | undefined {
	for (let index = 0; index < tiff.entries; index++) {
		let entry = tiff.directory + 2 + index * 12;
		if (tiff.view.getUint16(entry, tiff.little) === tag) return entry;
	}
	return undefined;
}

/**
 * Zeroes the directory at `offset` and every value it stores outside its entries; false when
 * the directory runs past the block.
 */
function clearDirectory(tiff: Tiff, offset: number): boolean {
	let { bytes, view, little } = tiff;
	if (offset < 8 || offset + 2 > bytes.length) return false;
	let entries = view.getUint16(offset, little);
	let end = offset + 2 + entries * 12 + 4;
	if (entries > MAX_ENTRIES || end > bytes.length) return false;
	for (let index = 0; index < entries; index++) {
		let entry = offset + 2 + index * 12;
		let size =
			(TYPE_SIZES[view.getUint16(entry + 2, little)] ?? 0) * view.getUint32(entry + 4, little);
		if (size <= 4) continue;
		let value = view.getUint32(entry + 8, little);
		if (value >= 8 && value + size <= bytes.length) bytes.fill(0, value, value + size);
	}
	bytes.fill(0, offset, end);
	return true;
}

/** Whether `value` is one of the eight orientations Exif defines. */
function isOrientation(value: number): value is ImageInfo.Orientation {
	return Number.isInteger(value) && value >= 1 && value <= 8;
}
