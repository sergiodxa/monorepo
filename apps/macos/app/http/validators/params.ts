/**
 * Route params as numbers: a note's place in the list, or a window's id. A param that
 * is not a whole number reads as `undefined`, which the controller answers as not found.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

/** A whole number written as digits, as a path segment carries it. */
const DIGITS = s.string().refine((value) => /^\d+$/.test(value), "Expected a whole number.");

/** The number in `params[name]`, or `undefined` when it is missing or not a whole number. */
export function numberParam(
	params: Record<string, string | undefined>,
	name: string,
): number | undefined {
	let parsed = s.parseSafe(s.object({ [name]: DIGITS }), params);
	return parsed.success ? Number(parsed.value[name]) : undefined;
}
