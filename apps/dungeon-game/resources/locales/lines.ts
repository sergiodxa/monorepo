/**
 * The few lines somebody has for one moment, each under a key of its own, for the texts of whoever speaks
 * during a trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The lines of a moment, which are said in turn: two of them, or three for the ones that come up most. */
export function lines(first: string, second: string): Record<"first" | "second", string>;
export function lines(
	first: string,
	second: string,
	third: string,
): Record<"first" | "second" | "third", string>;
export function lines(first: string, second: string, third?: string) {
	return third === undefined ? { first, second } : { first, second, third };
}
