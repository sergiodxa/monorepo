/**
 * The slime of the crystals, which stick out of its back until they break. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../../creatures/creature";
import type { Figure, Point } from "../../../creatures/figure";
import type { Variant, Within } from "../slime";

import { flat } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The crystals that stick out of the teal one, by where each grows from and where its point goes. */
const CRYSTALS = [
	{ from: [-0.5, 0.72], to: [-7, -7], half: 2.6 },
	{ from: [0.05, 0.9], to: [-0.6, -8.6], half: 3 },
	{ from: [0.55, 0.72], to: [6.6, -6], half: 2.4 },
] as const;

/** Draws the crystals, each with a lit side and a shaded one; broken ones are short stumps. */
function drawCrystals(figure: Figure, at: Within, { isBare }: Moment): void {
	for (let { from, half, to } of CRYSTALS) {
		let [x, y] = at(from[0], from[1]);
		let [far, high] = isBare ? [to[0] * 0.2, to[1] * 0.25] : to;
		let tip: Point = [x + far, y + high];
		figure.draw(
			flat([[x - half, y + 3], [x + far * 0.5 - half, y + high * 0.6], tip, [x + 0.6, y + 3]], "i"),
			flat([[x, y + 3], tip, [x + far * 0.5 + half, y + high * 0.5], [x + half, y + 3]], "j"),
		);
	}
}

/** The slime of the crystals, which stick out of its back until they break. */
export const crystalSlime: Variant = {
	palettes: dyed(
		{ a: "#a8e4ec", b: "#3c94ac", c: "#1c4c6c", i: "#f0d8ff", j: "#a468e0" },
		{ i: "#fff0b0", j: "#f0a030" },
	),
	behind: drawCrystals,
};
