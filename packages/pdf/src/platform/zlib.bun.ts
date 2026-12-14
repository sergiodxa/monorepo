/**
 * Bun's zlib: `node:zlib` compresses, at the level the caller picks, and `DecompressionStream`
 * inflates, which on Bun beats `node:zlib` once the caller gathers its input into large writes.
 * Each direction takes the faster of Bun's two backends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ZlibPlatform } from "./types.js";

import node from "./zlib.node.js";
import web from "./zlib.web.js";

/** The variant `#platform/zlib` resolves on Bun. */
export default {
	variant: "bun",
	deflate: node.deflate,
	inflate: web.inflate,
} satisfies ZlibPlatform;
