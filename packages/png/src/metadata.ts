/**
 * The metadata chunks of a PNG: `iCCP` (a zlib-compressed ICC profile), `eXIf` (an Exif TIFF
 * block) and the `iTXt` chunk holding XMP, read into `ImageInfo.metadata` on decode and
 * written back by `encode` with `metadata: "keep"`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "@sdxc/image";

import { exifTiff, readExifOrientation } from "@sdxc/image";
import { isSuccess, wrap } from "@sdxc/result";

import { writeChunk } from "./chunks.js";
import { deflate, inflate } from "./zlib.js";

/** The `iTXt` keyword XMP is stored under. */
const XMP_KEYWORD = "XML:com.adobe.xmp";

/** The profile name `encode` writes in `iCCP`, which readers show and nothing interprets. */
const PROFILE_NAME = "ICC profile";

/** The metadata chunks met before the image data, the first of each kind. */
export interface MetadataChunks {
	iCCP?: Uint8Array;
	eXIf?: Uint8Array;
	/** The `iTXt` chunk whose keyword names XMP. */
	xmp?: Uint8Array;
}

/** Keeps `data` in `found` when `type` is a metadata chunk not met before. */
export function collectMetadata(found: MetadataChunks, type: string, data: Uint8Array): void {
	if (type === "iCCP" && !found.iCCP) found.iCCP = data.slice();
	if (type === "eXIf" && !found.eXIf) found.eXIf = data.slice();
	if (type === "iTXt" && !found.xmp && startsWith(data, `${XMP_KEYWORD}\0`)) {
		found.xmp = data.slice();
	}
}

/**
 * The header's orientation and metadata from the chunks found. A chunk that cannot be read
 * (a profile that does not inflate, Exif that is not TIFF) is left out rather than failing.
 */
export async function readMetadata(
	found: MetadataChunks,
): Promise<{ orientation?: ImageInfo.Orientation; metadata?: ImageInfo.Metadata }> {
	let metadata: ImageInfo.Metadata = {};
	let icc = found.iCCP && (await readProfile(found.iCCP));
	if (icc) metadata.icc = icc;
	let exif = found.eXIf && exifTiff(found.eXIf);
	if (exif) metadata.exif = exif;
	let xmp = found.xmp && (await readXMP(found.xmp));
	if (xmp) metadata.xmp = xmp;
	if (Object.keys(metadata).length === 0) return {};
	let orientation = exif && readExifOrientation(exif);
	return orientation ? { orientation, metadata } : { metadata };
}

/** An `iCCP` chunk holding `icc` deflated under a fixed profile name. */
export async function profileChunk(icc: Uint8Array): Promise<Uint8Array> {
	let name = new TextEncoder().encode(PROFILE_NAME);
	let compressed = await deflate(icc);
	let data = new Uint8Array(name.length + 2 + compressed.length);
	data.set(name);
	data.set(compressed, name.length + 2);
	return writeChunk("iCCP", data);
}

/** The profile an `iCCP` payload compresses after its name, NUL and method byte. */
async function readProfile(data: Uint8Array): Promise<Uint8Array | undefined> {
	let name = data.indexOf(0);
	if (name < 1 || name > 79 || data[name + 1] !== 0) return undefined;
	return await inflated(data.subarray(name + 2));
}

/** The XMP text of an `iTXt` payload, inflated when its compression flag is set. */
async function readXMP(data: Uint8Array): Promise<Uint8Array | undefined> {
	let at = XMP_KEYWORD.length + 1;
	let compressed = data[at] === 1;
	if (data[at] !== 0 && !compressed) return undefined;
	let language = data.indexOf(0, at + 2);
	let translated = language < 0 ? -1 : data.indexOf(0, language + 1);
	if (translated < 0) return undefined;
	let text = data.subarray(translated + 1);
	return compressed ? await inflated(text) : text;
}

/** `bytes` inflated, or `undefined` when they are not a valid zlib stream. */
async function inflated(bytes: Uint8Array): Promise<Uint8Array | undefined> {
	let result = await wrap(() => inflate(bytes));
	return isSuccess(result) ? result.data : undefined;
}

/** Whether `bytes` start with the Latin-1 characters of `text`. */
function startsWith(bytes: Uint8Array, text: string): boolean {
	for (let index = 0; index < text.length; index++) {
		if (bytes[index] !== text.charCodeAt(index)) return false;
	}
	return true;
}
