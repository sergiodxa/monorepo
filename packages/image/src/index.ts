/**
 * The package entry point: the `Image` every format decodes to, the `ImageCodec` contract
 * each format package implements, the shared `ImageError`, `Images`, which decodes any
 * registered format by its content, the events a decode or encode dispatches, the slicer
 * and reader machinery the codecs share, the `maxPixels` check they run before allocating,
 * and the Exif reading they fill `ImageInfo` with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { Image, ImageBand, ImageCodec, ImageInfo } from "./image.js";
export type { ImageEventListener } from "./events.js";
export type { AnyImageCodec } from "./images.js";
export type { Slicer } from "./slicer.js";

export { DecodedImage, decoded } from "./decoded-image.js";
export { EncodedImage } from "./encoded-image.js";
export { exifTiff, keptMetadata, readExifOrientation, withoutExifGPS } from "./exif.js";
export {
	ImageEncodeProgressEvent,
	ImageErrorEvent,
	ImageHeaderEvent,
	ImageProgressEvent,
} from "./events.js";
export { ImageError } from "./image.js";
export { Images } from "./images.js";
export { checkMaxPixels, DEFAULT_MAX_PIXELS } from "./max-pixels.js";
export { createSlicer } from "./slicer.js";
