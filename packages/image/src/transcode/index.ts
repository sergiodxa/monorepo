/**
 * The `@sdxc/image/transcode` entry point: `transcode`, which decodes a file, applies image
 * operations and encodes the result in one call, on one thread where the runtime has them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { Operation } from "./operations.js";
export type { TranscodeOptions } from "./transcode.js";

export { transcode } from "./transcode.js";
