/**
 * The note form. One text field, required, because an empty submission has nothing
 * to show on the next page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { minLength } from "remix/data-schema/checks";
import * as f from "remix/data-schema/form-data";

/** The form's fields, as the action receives them. */
export const NoteSchema = f.object({
	body: f.field(s.string().pipe(minLength(1))),
});
