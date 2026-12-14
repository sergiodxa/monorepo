/**
 * The `png` codec: PNG behind `@sdxc/image`'s contract, so a registry of codecs recognises,
 * sizes, decodes and encodes PNG the same way it does every other format.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { PNG } from "./png.js";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { FORMAT } from "./format.js";
import { probe } from "./probe.js";
import { sniff } from "./sniff.js";

/**
 * PNG as an `@sdxc/image` codec: register it with `Images` to read PNG by content, or call
 * `png.encode` to write one with PNG's options checked.
 *
 * @example let images = new Images([png]);
 * @example let bytes = await png.encode(sticker, { alpha: "keep" }).bytes();
 */
export const png: PNG.Codec = {
	format: FORMAT.format,
	mimeType: FORMAT.mimeType,
	extensions: ["png"],
	sniff,
	probe,
	decode,
	encode,
	modules: {
		decode: () => import("./decode.task.js"),
		encode: () => import("./encode.task.js"),
	},
};
