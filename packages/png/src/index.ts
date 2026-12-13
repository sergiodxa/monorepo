/**
 * The package entry point: `encode` writes an `Image` as PNG bytes, `decode` reads any valid
 * PNG back into one, and `png` puts both behind `@sdxc/image`'s codec contract. Compression
 * runs on the platform's streams, so a Worker renders images with no WebAssembly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { PNG } from "./png.js";

export { png, probe, sniff } from "./codec.js";
export { decode } from "./decode.js";
export { encode } from "./encode.js";
