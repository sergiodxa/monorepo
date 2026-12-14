/**
 * `@sdxc/image/analyze`: functions that read an `Image` or a `DecodedImage` and return data
 * instead of pixels — colors, histograms, placeholders and hashes. Each streams the decode's
 * bands where its arithmetic allows, shares the thread in slices, and fails through a `Result`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { BlurhashOptions } from "./blurhash.js";
export type { PaletteColor, PaletteOptions } from "./palette.js";
export type { AverageColor, Color, Histogram } from "./stats.js";

export { blurhash } from "./blurhash.js";
export { dominantColor, palette } from "./palette.js";
export { hashDistance, perceptualHash } from "./perceptual-hash.js";
export { averageColor, histogram, isOpaque } from "./stats.js";
export { thumbhash } from "./thumbhash.js";
