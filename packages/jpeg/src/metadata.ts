/**
 * The `APPn` segments `encode` writes for `metadata: "keep"`: the Exif block in `APP1` and the
 * ICC profile split over as many `APP2` segments as it needs, in the layout every reader
 * joins back together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The `Exif\0\0` identifier that opens an Exif `APP1` segment. */
const EXIF_TAG = [0x45, 0x78, 0x69, 0x66, 0, 0];

/** The `ICC_PROFILE\0` identifier that opens each ICC `APP2` segment. */
const ICC_TAG = [0x49, 0x43, 0x43, 0x5f, 0x50, 0x52, 0x4f, 0x46, 0x49, 0x4c, 0x45, 0];

/** The most payload one segment holds: its 16-bit length counts itself. */
const MAX_PAYLOAD = 65533;

/** Profile bytes per `APP2` segment, after the identifier and the sequence and count bytes. */
const ICC_PIECE = MAX_PAYLOAD - 14;

/**
 * The segments for `exif` and `icc`, as bytes to write after `APP0`. An Exif block too large
 * for one segment is left out, since `APP1` cannot be split; a profile of more than 255
 * pieces is left out, since the count is one byte.
 */
export function metadataSegments(metadata: { exif?: Uint8Array; icc?: Uint8Array }): Uint8Array {
	let segments: Uint8Array[] = [];
	let { exif, icc } = metadata;
	if (exif && exif.length + EXIF_TAG.length <= MAX_PAYLOAD) {
		segments.push(segment(0xe1, [Uint8Array.from(EXIF_TAG), exif]));
	}
	let count = icc ? Math.ceil(icc.length / ICC_PIECE) : 0;
	if (icc && count >= 1 && count <= 255) {
		for (let index = 0; index < count; index++) {
			let piece = icc.subarray(index * ICC_PIECE, (index + 1) * ICC_PIECE);
			segments.push(segment(0xe2, [Uint8Array.from([...ICC_TAG, index + 1, count]), piece]));
		}
	}
	return join(segments);
}

/** One segment: the marker, the length and `parts` as its payload. */
function segment(marker: number, parts: Uint8Array[]): Uint8Array {
	let payload = join(parts);
	let length = payload.length + 2;
	return join([Uint8Array.from([0xff, marker, length >> 8, length & 0xff]), payload]);
}

/** `parts` one after another in a new buffer. */
function join(parts: Uint8Array[]): Uint8Array {
	let joined = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
	let offset = 0;
	for (let part of parts) {
		joined.set(part, offset);
		offset += part.length;
	}
	return joined;
}
