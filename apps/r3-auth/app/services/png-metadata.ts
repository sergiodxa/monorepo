/**
 * Drops the parts of a PNG that could expand without limit when read. Its profile and texts are
 * compressed apart from the pixels, so a small file can hold gigabytes of them, and the pixel
 * limit says nothing about it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The bytes before a PNG's first chunk. */
const SIGNATURE_LENGTH = 8;

/** A chunk's length, type and checksum, around its data. */
const CHUNK_OVERHEAD = 12;

/** The largest compressed color profile kept; those of cameras and screens take about 3 KB. */
const PROFILE_MAX_BYTES = 16 * 1024;

/** Chunks that only describe the picture in words. */
const TEXT_CHUNKS = ["tEXt", "zTXt", "iTXt"];

/**
 * The same PNG without its texts and without an oversized color profile. Chunks past a broken
 * length are left as they are for the decoder to refuse.
 */
export function withoutPngMetadata(png: Uint8Array): Uint8Array {
	let view = new DataView(png.buffer, png.byteOffset, png.byteLength);
	let kept = [png.subarray(0, SIGNATURE_LENGTH)];
	let offset = SIGNATURE_LENGTH;

	while (offset + CHUNK_OVERHEAD <= png.length) {
		let length = view.getUint32(offset);
		let type = String.fromCharCode(...png.subarray(offset + 4, offset + 8));
		let end = offset + CHUNK_OVERHEAD + length;
		let oversized = type === "iCCP" && length > PROFILE_MAX_BYTES;
		if (!oversized && !TEXT_CHUNKS.includes(type)) kept.push(png.subarray(offset, end));
		offset = end;
	}

	let result = new Uint8Array(kept.reduce((total, part) => total + part.length, 0));
	let position = 0;
	for (let part of kept) {
		result.set(part, position);
		position += part.length;
	}
	return result;
}
