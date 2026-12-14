/**
 * Reads an ICC profile's header and tag table, with every offset checked against the bytes, so
 * a forged or truncated profile becomes an `ImageError` with format `"icc"` instead of a read
 * past the end. Tag payloads are handed out as bounded views for the curve and LUT readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { ImageError } from "../../image.js";

/** The ICC header's length; the tag count follows it. */
const HEADER_LENGTH = 128;

/** More tags than any real profile holds, bounding the work a forged count causes. */
const MAX_TAGS = 1024;

/** What the header says and where each tag's payload sits. */
export interface Profile {
	/** The major version, 2 or 4, which decides how `mft2` Lab values are encoded. */
	version: number;
	/** The device class signature, such as `mntr` or `prtr`. */
	deviceClass: string;
	/** The data color space signature, such as `RGB `, `GRAY` or `CMYK`. */
	colorSpace: string;
	/** The profile connection space, `XYZ ` or `Lab `. */
	pcs: string;
	/** Tag payloads by signature, each a view bounded by the tag table's size. */
	tags: Map<string, Uint8Array>;
}

/** A failure of a profile that breaks the ICC format. */
export function corrupt(message: string): Result<never, ImageError> {
	return failure(new ImageError("icc", "corrupt", message));
}

/** A failure of a valid profile using a feature conversion does not implement. */
export function unsupported(message: string): Result<never, ImageError> {
	return failure(new ImageError("icc", "unsupported", message));
}

/** The unsigned byte at `offset`, 0 past the end. */
export function u8(bytes: Uint8Array, offset: number): number {
	return bytes[offset] ?? 0;
}

/** The big-endian unsigned 16-bit integer at `offset`, 0 past the end. */
export function u16(bytes: Uint8Array, offset: number): number {
	return (u8(bytes, offset) << 8) | u8(bytes, offset + 1);
}

/** The big-endian unsigned 32-bit integer at `offset`, 0 past the end. */
export function u32(bytes: Uint8Array, offset: number): number {
	return u16(bytes, offset) * 0x10000 + u16(bytes, offset + 2);
}

/** The big-endian `s15Fixed16Number` at `offset`. */
export function s15(bytes: Uint8Array, offset: number): number {
	return (u32(bytes, offset) | 0) / 65536;
}

/** The four-character signature at `offset`. */
export function signature(bytes: Uint8Array, offset: number): string {
	return String.fromCharCode(
		u8(bytes, offset),
		u8(bytes, offset + 1),
		u8(bytes, offset + 2),
		u8(bytes, offset + 3),
	);
}

/**
 * Parses the header and tag table. A declared size beyond the bytes fails as `"truncated"`; a
 * missing `acsp` signature or a tag outside the profile fails as `"corrupt"`.
 */
export function readProfile(bytes: Uint8Array): Result<Profile, ImageError> {
	if (bytes.length < HEADER_LENGTH + 4)
		return corrupt("The ICC profile is shorter than its header");
	if (signature(bytes, 36) !== "acsp") return corrupt("The ICC profile lacks its acsp signature");
	let size = u32(bytes, 0);
	if (size > bytes.length) {
		return failure(
			new ImageError(
				"icc",
				"truncated",
				`The ICC profile declares ${size} bytes of ${bytes.length}`,
			),
		);
	}
	let end = size < HEADER_LENGTH + 4 ? bytes.length : size;
	let count = u32(bytes, HEADER_LENGTH);
	if (count > MAX_TAGS || HEADER_LENGTH + 4 + count * 12 > end) {
		return corrupt(`The ICC tag table of ${count} tags runs past the profile`);
	}
	let tags = new Map<string, Uint8Array>();
	for (let index = 0; index < count; index++) {
		let entry = HEADER_LENGTH + 4 + index * 12;
		let tag = signature(bytes, entry);
		let offset = u32(bytes, entry + 4);
		let length = u32(bytes, entry + 8);
		if (offset + length > end || length < 8) {
			return corrupt(`The ICC tag ${tag} lies outside the profile`);
		}
		if (!tags.has(tag)) tags.set(tag, bytes.subarray(offset, offset + length));
	}
	return success({
		version: u8(bytes, 8),
		deviceClass: signature(bytes, 12),
		colorSpace: signature(bytes, 16),
		pcs: signature(bytes, 20),
		tags,
	});
}

/** An `XYZ ` tag's first value, or `undefined` when the tag is absent or malformed. */
export function readXYZ(tag: Uint8Array | undefined): number[] | undefined {
	if (!tag || tag.length < 20 || signature(tag, 0) !== "XYZ ") return undefined;
	return [s15(tag, 8), s15(tag, 12), s15(tag, 16)];
}

/** An `sf32` tag holding a 3×3 matrix, such as `chad`, or `undefined` when malformed. */
export function readMatrix(tag: Uint8Array | undefined): number[] | undefined {
	if (!tag || tag.length < 44 || signature(tag, 0) !== "sf32") return undefined;
	return Array.from({ length: 9 }, (_, index) => s15(tag, 8 + index * 4));
}
