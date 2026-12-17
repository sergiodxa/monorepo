/**
 * Schema for the username check's query string: the name someone is typing, trimmed the way
 * the form that saves it trims, so both look up the same one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

/** Most characters a name or username may have, so neither breaks the pages that show it. */
export const NAME_MAX_LENGTH = 80;

/** A username to look up. */
export const UsernameQuerySchema = s.object({
	username: s
		.string()
		.transform((value) => value.trim())
		.pipe(checks.minLength(1), checks.maxLength(NAME_MAX_LENGTH)),
});

/** The username a path names, exactly as stored. */
export const UsernameParamsSchema = s.object({ username: s.string() });
