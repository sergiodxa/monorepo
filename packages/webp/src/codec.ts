/**
 * The `webp` codec object, WebP behind the `@sdxc/image` contract: `sniff` on the RIFF
 * signature, `probe` on the first image header, `decode`, and `encode`, so `Images` reads
 * and writes WebP through it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { WebP } from "./webp.js";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { FORMAT } from "./errors.js";
import { probe } from "./probe.js";
import { sniff } from "./sniff.js";

/**
 * WebP as an `ImageCodec`, for `new Images([png, webp])`.
 *
 * @example let info = webp.probe(bytes); // { format: "webp", width, height, alpha }
 * @example let file = await webp.encode(image, { lossless: true }).bytes();
 */
export const webp: WebP.Codec = {
	format: FORMAT,
	mimeType: "image/webp",
	extensions: ["webp"],
	sniff,
	probe,
	decode,
	encode,
	modules: {
		decode: () => import("./decode.task.js"),
		encode: () => import("./encode.task.js"),
	},
};
