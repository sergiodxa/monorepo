/**
 * The `@sdxc/image/resize` entry point: `resize`, which scales an `Image` or a streaming
 * `DecodedImage` with Lanczos-3, Mitchell, box or bilinear filtering and returns a
 * `DecodedImage`, with the option types it takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { FilterName } from "./filters.js";
export type { FitName } from "./plan.js";
export type { ResizeOptions } from "./resize.js";

export { resize } from "./offloaded.js";
