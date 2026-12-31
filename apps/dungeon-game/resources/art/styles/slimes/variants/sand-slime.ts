/**
 * The slime of the sand, crossed by its bands. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "../../../creatures/figure";
import type { Variant, Within } from "../slime";

import { limb } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The bands of the sand one, which bend as it leans. */
function drawBands(figure: Figure, at: Within): void {
	for (let [up, key] of [
		[0.62, "a"],
		[0.44, "g"],
		[0.24, "a"],
	] as const)
		figure.mark(
			limb(
				[at(-0.62, up), at(-0.2, up + 0.07), at(0.22, up - 0.04), at(0.6, up + 0.03)],
				0.9,
				0.9,
				key,
			),
		);
}

/** The slime of the sand, crossed by its bands. */
export const sandSlime: Variant = {
	palettes: dyed(
		{ a: "#fff0c8", b: "#dcb880", c: "#94704c", g: "#b88c5c" },
		{ a: "#ffd8c0", b: "#e89070", c: "#984838", g: "#c06850" },
	),
	isEmpty: true,
	inside: drawBands,
};
