/**
 * The `@sdxc/image/transform` entry point: operations that take an `Image` or a `DecodedImage`
 * and return a `DecodedImage`, so they nest, stream where they can, slice their work and fail
 * through the readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { QuantizeOptions } from "./quantize.js";

export { quantize } from "./quantize.js";
