/**
 * The `@sdxc/image/transform` entry point: operations that take an `Image` or a `DecodedImage`
 * and return a `DecodedImage`, so they nest, stream where they can, slice their work and fail
 * through the readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { ToSRGBOptions } from "./color/index.js";
export type { BlurOptions, SharpenOptions } from "./filters.js";
export type { CropOptions, ExtendOptions, Region, TrimOptions } from "./geometry.js";
export type { Color } from "./options.js";
export type { QuantizeOptions } from "./quantize.js";
export type { SmartCropOptions } from "./smart-crop.js";
export type { ModulateOptions, NormalizeOptions } from "./tone.js";

export { ColorProfile, toSRGB } from "./color/index.js";
export { blur, sharpen } from "./filters.js";
export { crop, extend, flip, flop, rotate, trim } from "./geometry.js";
export { orient } from "./orient.js";
export { quantize } from "./quantize.js";
export { smartCrop, smartCropRegion } from "./smart-crop.js";
export {
	contrast,
	duotone,
	flatten,
	gamma,
	grayscale,
	invert,
	modulate,
	normalize,
	tint,
} from "./tone.js";
