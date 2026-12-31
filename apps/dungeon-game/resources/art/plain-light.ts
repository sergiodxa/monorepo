/**
 * The light of what belongs to no god, which the frames and the medals start from before they take the one of
 * somebody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The light of a character without a god, from its heart to its edge. */
export const PLAIN_LIGHT = ["#ffffff", "#cdb8ff", "#44387c"] as const;

const [BRIGHT, MIDDLE, DEEP] = PLAIN_LIGHT;

/** What is drawn in the light of somebody: its bright, its middle and its deep color, and the dark around the shapes. */
export const IN_LIGHT = { default: { b: BRIGHT, m: MIDDLE, d: DEEP, k: "#0a0818" } };

/** The colors to give to what is drawn in a light, from the three of it. */
export function inLight([b, m, d]: readonly [string, string, string]) {
	return { b, m, d };
}
