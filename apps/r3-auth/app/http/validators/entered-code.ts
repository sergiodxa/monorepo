/**
 * The one shape every form's code takes: a single value, or one per box of the code field,
 * which arrive as a list and read as the code they spell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

/** Longest code accepted, above any recovery code with its spaces, so a paste stays bounded. */
const CODE_MAX_LENGTH = 64;

/** A code as typed. What it is, and whether it is right, is for the service to tell. */
export function enteredCode() {
	return s
		.union([s.string(), s.array(s.string())])
		.transform((value) => (typeof value === "string" ? value : value.join("")))
		.refine((value) => value.length > 0 && value.length <= CODE_MAX_LENGTH, "Invalid code");
}
