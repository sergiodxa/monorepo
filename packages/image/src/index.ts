/**
 * The package entry point: the `Image` every format decodes to, the `ImageCodec` contract
 * each format package implements, the shared `ImageError`, and `Images`, which decodes any
 * registered format by its content.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { Image, ImageCodec, ImageInfo } from "./image.js";
export type { AnyImageCodec } from "./images.js";

export { ImageError } from "./image.js";
export { Images } from "./images.js";
