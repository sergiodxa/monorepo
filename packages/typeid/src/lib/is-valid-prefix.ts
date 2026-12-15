/**
 * Validation for TypeID prefixes per the specification.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Maximum TypeID prefix length defined by the specification. */
const MAX_PREFIX_LENGTH = 63;

/** ASCII code for "a". */
const LOWER_CASE_A = 97;

/** ASCII code for "z". */
const LOWER_CASE_Z = 122;

/** ASCII code for "_". */
const UNDERSCORE = 95;

/**
 * Checks whether a string is a valid TypeID prefix.
 *
 * Valid prefixes are up to 63 characters, use only lowercase ASCII letters and
 * underscores, and cannot start or end with an underscore.
 * @param string Prefix candidate.
 * @returns Whether the prefix is valid.
 * @example
 * isValidPrefix("user_profile");
 * // true
 */
export function isValidPrefix(string: string): boolean {
	return isPrefixAt(string, string.length);
}

/**
 * Whether the first `end` characters of `text` are a valid TypeID prefix, so a parser checks the
 * prefix in place without slicing it out first.
 */
export function isPrefixAt(text: string, end: number): boolean {
	if (end > MAX_PREFIX_LENGTH) return false;
	if (end === 0) return true;

	let code = text.charCodeAt(0);
	if (code < LOWER_CASE_A || code > LOWER_CASE_Z) return false;
	code = text.charCodeAt(end - 1);
	if (code < LOWER_CASE_A || code > LOWER_CASE_Z) return false;

	for (let index = 1; index < end - 1; index++) {
		code = text.charCodeAt(index);
		if ((code < LOWER_CASE_A || code > LOWER_CASE_Z) && code !== UNDERSCORE) return false;
	}

	return true;
}
