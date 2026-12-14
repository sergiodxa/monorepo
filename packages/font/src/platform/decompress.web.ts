import { inflate } from "../inflate.js";
import { decompressBrotli } from "../woff2/brotli.js";

/**
 * The decompressors in plain TypeScript, the variant workerd, browsers and any other runtime
 * resolve: their web platform only decompresses asynchronously, and `parseFont` answers
 * synchronously.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecompressPlatform } from "./types.js";

/** The TypeScript zlib and Brotli decoders. */
export default { variant: "web", inflate, decompressBrotli } satisfies DecompressPlatform;
