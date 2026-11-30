/**
 * Barrel for `@sdxc/ui/reading`: the parts of long-form and serial reading, such as a
 * serial's contents, a reader's place in a story, reading settings, book covers and shelves.
 * Each module also imports on its own, as `@sdxc/ui/reading/serial-contents`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { BookCover } from "./book-cover.js";
export { BookProse } from "./book-prose.js";
export { Bookshelf } from "./bookshelf.js";
export { MarginEntry } from "./margin-entry.js";
export { ProgressTrack } from "./progress-track.js";
export { ReaderSettings } from "./reader-settings.js";
export { ReadingProgress } from "./reading-progress.js";
export { SerialContents } from "./serial-contents.js";
