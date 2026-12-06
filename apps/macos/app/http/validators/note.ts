/**
 * The note form. One text field, required and capped, because an empty note has
 * nothing to show and the counter beside the field promises the same limit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { countCharacters } from "@sdxc/ui/character-count";
import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";

import { NOTE_MAX_LENGTH } from "~/config/notes";

/** The form's fields, as the action receives them. */
export const NoteSchema = f.object({
	body: f.field(
		s
			.string()
			.refine((body) => body.trim().length > 0, "Write a note.")
			.refine((body) => countCharacters(body) <= NOTE_MAX_LENGTH, "The note is too long."),
	),
});
