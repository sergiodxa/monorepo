/**
 * The `jpeg` codec: JPEG behind `@sdxc/image`'s contract, so a registry of codecs recognises,
 * sizes, decodes and encodes JPEG the same way it does every other format.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { JPEG } from "./jpeg.js";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { FORMAT } from "./format.js";
import { probe } from "./probe.js";
import { sniff } from "./sniff.js";

/**
 * JPEG as an `ImageCodec`: `sniff` matches `FF D8 FF`, `probe` reads the frame header,
 * `decode` returns the pixels with their Exif orientation and `encode` writes baseline or
 * progressive JFIF.
 *
 * @example let images = new Images([png, jpeg]);
 * @example let card = await jpeg.encode(image, { quality: 86 }).bytes();
 */
export const jpeg: JPEG.Codec = {
	format: FORMAT.format,
	mimeType: FORMAT.mimeType,
	extensions: ["jpg", "jpeg"],
	sniff,
	probe,
	decode,
	encode,
	modules: {
		decode: () => import("./decode.task.js"),
		encode: () => import("./encode.task.js"),
	},
};
