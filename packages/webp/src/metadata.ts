/**
 * The metadata chunks of an extended WebP file: `ICCP`, which precedes the image, and `EXIF`
 * and `XMP `, which follow it. `VP8X`'s flags say which are present, so a decode reads each
 * one only when the file declares it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "@sdxc/image";

import { exifTiff, readExifOrientation } from "@sdxc/image";

import { fourCC, uint32 } from "./riff.js";

/** `VP8X` flag: an `ICCP` chunk follows. */
export const ICC_FLAG = 0x20;

/** `VP8X` flag: an `EXIF` chunk is present. */
export const EXIF_FLAG = 0x08;

/** `VP8X` flag: an `XMP ` chunk is present. */
export const XMP_FLAG = 0x04;

/**
 * Adds the metadata chunks found whole in `bytes` from `start` to `end` to `info`, keeping
 * any block already there, and the orientation its Exif holds. A chunk cut off by `end`, or
 * an Exif block that is not TIFF, is left out.
 */
export function addMetadata(info: ImageInfo, bytes: Uint8Array, start: number, end: number): void {
	let metadata: ImageInfo.Metadata = { ...info.metadata };
	let offset = start;
	while (offset + 8 <= end) {
		let tag = fourCC(bytes, offset);
		let size = uint32(bytes, offset + 4);
		let next = offset + 8 + size;
		if (next > end) break;
		let data = bytes.subarray(offset + 8, next);
		if (tag === "ICCP" && !metadata.icc) metadata.icc = data.slice();
		if (tag === "EXIF" && !metadata.exif) {
			let tiff = exifTiff(data);
			if (tiff) metadata.exif = tiff.slice();
		}
		if (tag === "XMP " && !metadata.xmp) metadata.xmp = data.slice();
		offset = next + (size & 1);
	}
	if (Object.keys(metadata).length > 0) info.metadata = metadata;
	let orientation = metadata.exif && readExifOrientation(metadata.exif);
	if (orientation) info.orientation = orientation;
}
