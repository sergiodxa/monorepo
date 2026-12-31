/**
 * A spit of venom with a drop that falls behind. One of the shots of foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

import { ball, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { FLIGHT } from "./flight";

/** The colors of venom. */
export const VENOM: Palette = {
	o: "#1c3820",
	w: "#f0ffc0",
	p: "#a8e848",
	P: "#58a838",
	Q: "#306830",
	d: "#58a83890",
	D: "#30683070",
};

/** A spit of venom with a drop that falls behind. */
export const venom = animate(FLIGHT, VENOM, (effect, frame) => {
	let swell = frame % 2 === 0 ? 0.4 : 0;
	effect.draw(
		limb(
			[
				[1, 0],
				[-5, 0],
				[-11, frame % 2 === 0 ? 1 : -1],
			],
			4 + swell,
			0.8,
			"pPQ",
		),
	);
	effect.mark(ball(1, -1.4, 1.5, 1, "w"));
	effect.draw(ball(-14 + frame, (frame % 3) - 1, 1.1, 1.1, "p"));
});
