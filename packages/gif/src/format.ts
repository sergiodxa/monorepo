/**
 * The facts of the format every module reports: its name in errors and its MIME type. They live
 * alone so an entry point that needs only them loads nothing else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/** What errors and headers call the format, and the type its files are served with. */
export const FORMAT = { format: "gif", mimeType: "image/gif" } as const;
