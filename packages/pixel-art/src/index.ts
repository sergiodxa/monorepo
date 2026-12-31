/**
 * The package entry point: `Bitmap` draws and transforms palette pixel art, `Sprite` animates
 * several, `Autotile` joins them in a map, `Font` writes with them, `Sheet` puts many in one image
 * and `ramp` finds their shades. Bitmaps and sprites store themselves as JSON a server can send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { Autotile } from "./autotile.js";
export { Bitmap, PixelArtError } from "./bitmap.js";
export type { Palette, PaletteOf } from "./bitmap.js";
export { Font } from "./font.js";
export { ramp } from "./ramp.js";
export { Sheet } from "./sheet.js";
export { Sprite } from "./sprite.js";
