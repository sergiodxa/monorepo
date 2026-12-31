/**
 * The color of a spark by how much of its life has passed. Shared by the animations of the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The color of a spark by how much of its life has passed. */
export function heatOf(age: number): string {
	if (age > 0.6) return "R";
	return age > 0.28 ? "r" : "f";
}
