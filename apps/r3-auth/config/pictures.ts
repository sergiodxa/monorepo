/**
 * What an uploaded profile picture may be and what is kept of it. The server decides with
 * these values and the browser reads them to shrink a photo before sending it, so both agree
 * on what is too large.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The largest file accepted, in bytes. */
export const PICTURE_MAX_BYTES = 1024 * 1024;

/**
 * The most pixels decoded. A progressive photo takes about 12 bytes a pixel while it is
 * read, so this stays near 75 MB of the 128 MB a Worker has.
 */
export const PICTURE_MAX_PIXELS = 6_000_000;

/** The side of the square kept, in pixels. A smaller picture keeps its own size. */
export const PICTURE_SIZE = 512;

/** The formats read, as an `<input type="file">` names them. */
export const PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp"];
