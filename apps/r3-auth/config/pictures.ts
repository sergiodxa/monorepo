/**
 * What an uploaded profile picture or app logo may be and what is kept of it. The server
 * decides with these values and the browser reads them to shrink a file before sending it, so
 * both agree on what is too large.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The largest profile picture accepted, in bytes. */
export const PICTURE_MAX_BYTES = 1024 * 1024;

/** The largest app logo accepted, in bytes. Only administrators send one. */
export const LOGO_MAX_BYTES = 5 * 1024 * 1024;

/**
 * The most pixels decoded. A progressive photo takes about 12 bytes a pixel while it is
 * read, so this stays near 75 MB of the 128 MB a Worker has.
 */
export const PICTURE_MAX_PIXELS = 6_000_000;

/**
 * The longest side kept, in pixels: of the square cut from a profile picture, and of a whole
 * logo. A smaller file keeps its own size.
 */
export const PICTURE_SIZE = 512;

/** The formats read, as an `<input type="file">` names them. */
export const PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp"];
