/**
 * The strokes the icons of the weapons share: the light on a blade, the leather of a handle and the parts of a
 * crystal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The tone of a blade: light on its upper side and dark on the lower one. */
export function blade(aside: number): string {
	if (aside < 0) return "b";
	return aside === 0 ? "a" : "A";
}

/** The key of a handle two pixels wide, light or dark, by how far from its middle a pixel is. */
export function grip(off: number, isLight: boolean): string | null {
	if (off > 1) return null;
	return isLight ? "k" : "K";
}

/** The tone of a round crystal, lit from its upper left corner. */
export function crystal(lean: number): string {
	if (lean < -1) return "x";
	return lean > 1 ? "z" : "y";
}
