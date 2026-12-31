/**
 * The package entry point: `Bitmap` draws and transforms palette pixel art, `Sprite` animates
 * several of them, and `Sheet` puts many in one image. The first two store themselves as JSON a
 * server can send. Nothing runs at import time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { Bitmap, PixelArtError } from "./bitmap.js";
export type { Palette, PaletteOf } from "./bitmap.js";
export { Sheet } from "./sheet.js";
export { Sprite } from "./sprite.js";
