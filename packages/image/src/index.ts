/**
 * The package entry point: the `Image` every format decodes to, the `ImageCodec` contract
 * each format package implements, the shared `ImageError`, `Images`, which decodes any
 * registered format by its content, and the slicer and band stream the codecs share.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { Image, ImageBand, ImageCodec, ImageInfo, ImageStream } from "./image.js";
export type { AnyImageCodec } from "./images.js";
export type { Slicer } from "./slicer.js";

export { collect } from "./collect.js";
export { ImageError } from "./image.js";
export { Images } from "./images.js";
export { createSlicer } from "./slicer.js";
