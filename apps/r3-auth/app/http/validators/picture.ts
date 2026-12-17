/**
 * Reads what a form says about an account's picture or an app's logo: a file to use, a request
 * to remove the one there is, or neither. A browser posts an untouched file input as an empty file, so that
 * is how "neither" arrives. What the file holds is checked when it is decoded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The name the file input posts under. */
export const PICTURE_FIELD = "picture";

/** The name the "Remove" checkbox posts under. */
export const REMOVE_PICTURE_FIELD = "removePicture";

/** The names an app's logo and its "Remove" checkbox post under. */
export const LOGO_FIELD = "logo";
export const REMOVE_LOGO_FIELD = "removeLogo";

/** Stands in for a file too large to keep while the form was read. */
export const OVERSIZED_PICTURE = "oversized";

/** What was asked of the picture. */
export type SubmittedPicture =
	| { type: "keep" }
	| { type: "remove" }
	| { type: "oversized" }
	| { type: "file"; file: File };

/** Reads one pair of fields; a new file wins over a request to remove the old one. */
function submitted(formData: FormData, field: string, removeField: string): SubmittedPicture {
	let file = formData.get(field);
	if (file === OVERSIZED_PICTURE) return { type: "oversized" };
	if (file instanceof File && file.size > 0) return { type: "file", file };
	return formData.has(removeField) ? { type: "remove" } : { type: "keep" };
}

/** What the form asks of the account's picture. */
export function submittedPicture(formData: FormData): SubmittedPicture {
	return submitted(formData, PICTURE_FIELD, REMOVE_PICTURE_FIELD);
}

/** What the form asks of the app's logo. */
export function submittedLogo(formData: FormData): SubmittedPicture {
	return submitted(formData, LOGO_FIELD, REMOVE_LOGO_FIELD);
}
