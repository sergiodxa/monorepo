/**
 * The RIFF container an encoded WebP travels in: the simple form holding one `VP8 ` or `VP8L`
 * chunk, and the extended form whose `VP8X` header announces an `ALPH` chunk beside a lossy
 * bitstream and kept `ICCP` and `EXIF` chunks. Chunks are padded to an even size, as RIFF requires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { EXIF_FLAG, ICC_FLAG } from "./metadata.js";

/** The `VP8X` flag announcing an alpha channel. */
const ALPHA_FLAG = 0x10;

/** The metadata blocks an encode copies into the file. */
export interface KeptMetadata {
	icc?: Uint8Array;
	exif?: Uint8Array;
}

/** Writes the four characters of `tag` at `offset`. */
function writeTag(bytes: Uint8Array, offset: number, tag: string): void {
	for (let index = 0; index < 4; index++) bytes[offset + index] = tag.charCodeAt(index);
}

/** Writes `value` as four little-endian bytes at `offset`. */
function writeUint32(bytes: Uint8Array, offset: number, value: number): void {
	bytes[offset] = value & 0xff;
	bytes[offset + 1] = (value >>> 8) & 0xff;
	bytes[offset + 2] = (value >>> 16) & 0xff;
	bytes[offset + 3] = (value >>> 24) & 0xff;
}

/** Writes `value` as three little-endian bytes at `offset`. */
function writeUint24(bytes: Uint8Array, offset: number, value: number): void {
	bytes[offset] = value & 0xff;
	bytes[offset + 1] = (value >>> 8) & 0xff;
	bytes[offset + 2] = (value >>> 16) & 0xff;
}

/** A RIFF `WEBP` file holding `chunks` in order, each `[tag, payload]`. */
export function riff(chunks: ReadonlyArray<readonly [string, Uint8Array]>): Uint8Array {
	let size = 12;
	for (let [, payload] of chunks) size += 8 + payload.length + (payload.length & 1);
	let bytes = new Uint8Array(size);
	writeTag(bytes, 0, "RIFF");
	writeUint32(bytes, 4, size - 8);
	writeTag(bytes, 8, "WEBP");
	let offset = 12;
	for (let [tag, payload] of chunks) {
		writeTag(bytes, offset, tag);
		writeUint32(bytes, offset + 4, payload.length);
		bytes.set(payload, offset + 8);
		offset += 8 + payload.length + (payload.length & 1);
	}
	return bytes;
}

/** The `VP8X` payload for a `width` by `height` canvas, flagging alpha and kept metadata. */
export function extendedHeader(
	width: number,
	height: number,
	alpha: boolean,
	kept: KeptMetadata,
): Uint8Array {
	let bytes = new Uint8Array(10);
	bytes[0] = (alpha ? ALPHA_FLAG : 0) | (kept.icc ? ICC_FLAG : 0) | (kept.exif ? EXIF_FLAG : 0);
	writeUint24(bytes, 4, width - 1);
	writeUint24(bytes, 7, height - 1);
	return bytes;
}

/**
 * The file around `image`, the bitstream chunks in order: the simple form when an `ALPH`
 * chunk and metadata are both absent, else `VP8X` (flagging `alpha`), then `ICCP` before the
 * image and `EXIF` after it.
 */
export function container(
	width: number,
	height: number,
	alpha: boolean,
	image: ReadonlyArray<readonly [string, Uint8Array]>,
	kept: KeptMetadata,
): Uint8Array {
	let extended = image.some(([tag]) => tag === "ALPH") || kept.icc || kept.exif;
	if (!extended) return riff(image);
	let chunks: Array<readonly [string, Uint8Array]> = [
		["VP8X", extendedHeader(width, height, alpha, kept)],
	];
	if (kept.icc) chunks.push(["ICCP", kept.icc]);
	chunks.push(...image);
	if (kept.exif) chunks.push(["EXIF", kept.exif]);
	return riff(chunks);
}
