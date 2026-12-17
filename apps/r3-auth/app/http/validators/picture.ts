/**
 * Reads what a form says about the account's picture: a file to use, a request to remove the
 * one there is, or neither. A browser posts an untouched file input as an empty file, so that
 * is how "neither" arrives. What the file holds is checked when it is decoded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The name the file input posts under. */
export const PICTURE_FIELD = "picture";

/** The name the "Remove" checkbox posts under. */
export const REMOVE_PICTURE_FIELD = "removePicture";

/** Stands in for a file too large to keep while the form was read. */
export const OVERSIZED_PICTURE = "oversized";

/** What was asked of the picture. */
export type SubmittedPicture =
	| { type: "keep" }
	| { type: "remove" }
	| { type: "oversized" }
	| { type: "file"; file: File };

/** Reads the picture fields; a new file wins over a request to remove the old one. */
export function submittedPicture(formData: FormData): SubmittedPicture {
	let file = formData.get(PICTURE_FIELD);
	if (file === OVERSIZED_PICTURE) return { type: "oversized" };
	if (file instanceof File && file.size > 0) return { type: "file", file };
	return formData.has(REMOVE_PICTURE_FIELD) ? { type: "remove" } : { type: "keep" };
}
