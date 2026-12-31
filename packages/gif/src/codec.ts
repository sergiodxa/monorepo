/**
 * The `gif` codec: GIF behind `@sdxc/image`'s contract, so a registry of codecs recognises, sizes,
 * decodes and encodes it the same way it does every other format.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { GIF } from "./gif.js";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { FORMAT } from "./format.js";
import { probe } from "./probe.js";
import { sniff } from "./sniff.js";

/**
 * GIF as an `@sdxc/image` codec: register it with `Images` to read GIF by content, or call
 * `gif.encode` to write one. It handles still images, the first one of an animated file.
 *
 * @example let images = new Images([gif, png]);
 * @example let bytes = await gif.encode(image, { colors: 64 }).bytes();
 */
export const gif: GIF.Codec = {
	format: FORMAT.format,
	mimeType: FORMAT.mimeType,
	extensions: ["gif"],
	sniff,
	probe,
	decode,
	encode,
};
