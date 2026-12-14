/**
 * The eight comparisons one version can be asked to stand in against another,
 * covering what a rollout rule or a compatibility check needs without the range
 * grammar and its parser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SemVerComparison } from "./types.js";

import { LEFT, RIGHT, precedence, scan } from "./scan.js";

/**
 * Answer whether `value` stands in the named relation to `against`. A prerelease
 * takes part by precedence alone, so `1.2.4-rc.1` satisfies `^ 1.2.3`. Either
 * side that is not a version answers `false`, matching nothing rather than failing.
 *
 * @param value - The version being tested, e.g. one read from a request.
 * @param comparison - Which relation must hold.
 * @param against - The version the rule was written against.
 *
 * @example
 * satisfies("1.4.0", "~", "1.4.2"); // false
 * @example
 * satisfies("1.9.0", "^", "1.4.2"); // true
 * @example
 * satisfies("nightly", ">", "1.0.0"); // false
 */
export function satisfies(value: string, comparison: SemVerComparison, against: string): boolean {
	if (!scan(value, LEFT) || !scan(against, RIGHT)) return false;

	let order = precedence(value, against);

	switch (comparison) {
		case "=":
			return order === 0;
		case "!=":
			return order !== 0;
		case "<":
			return order < 0;
		case "<=":
			return order <= 0;
		case ">":
			return order > 0;
		case ">=":
			return order >= 0;
		case "~":
			return order >= 0 && sharesMinor();
		case "^":
			return order >= 0 && sharesLeadingElement();
	}
}

/** Holds when the value sits in the minor series the rule names, which is the width of a `~`. */
function sharesMinor(): boolean {
	return LEFT.major === RIGHT.major && LEFT.minor === RIGHT.minor;
}

/**
 * Holds when the value keeps the element the rule stakes its compatibility on — the major,
 * or for a `0.x` rule the minor, or for a `0.0.x` rule the patch — which is what makes
 * `^0.2.3` exclude `0.3.0`.
 */
function sharesLeadingElement(): boolean {
	if (RIGHT.major !== 0) return LEFT.major === RIGHT.major;
	if (RIGHT.minor !== 0) return LEFT.major === 0 && LEFT.minor === RIGHT.minor;

	return LEFT.major === 0 && LEFT.minor === 0 && LEFT.patch === RIGHT.patch;
}
