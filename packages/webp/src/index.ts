/**
 * The package entry point: `decode` reads lossy, lossless and alpha WebP files (and the first
 * frame of an animation) into straight RGBA, `encode` writes them, `sniff` and `probe` read
 * only the header, and `webp` puts them behind the `@sdxc/image` codec contract.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { WebP } from "./webp.js";

export { probe, sniff, webp } from "./codec.js";
export { decode } from "./decode.js";
export { encode } from "./encode.js";
