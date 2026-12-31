/**
 * The color of a leaf of many: one in some is a petal, and the rest take turns in two greens. Shared by the
 * animations of the magic of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The color of a leaf of many: one in some is a petal, and the rest take turns in two greens. */
export function tintOf(index: number, petals: number): string {
	if (index % petals === 0) return "y";
	return index % 2 === 0 ? "j" : "J";
}
