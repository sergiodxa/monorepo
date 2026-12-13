/**
 * The package entry point: `decode` reads baseline and progressive JPEG into an `Image`,
 * whole or streamed, `encode` writes one as JFIF, and `jpeg` puts both behind
 * `@sdxc/image`'s codec contract, all in TypeScript with no WebAssembly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { JPEG } from "./jpeg.js";

export { jpeg } from "./codec.js";
export { decode } from "./decode.js";
export { encode } from "./encode.js";
export { sniff } from "./markers.js";
export { probe } from "./probe.js";
