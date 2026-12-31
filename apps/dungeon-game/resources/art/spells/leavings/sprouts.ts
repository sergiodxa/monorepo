/**
 * Shoots with two leaves that lean one way and the other. One of the things a breath leaves behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

import { ball, curve, limb } from "../../creatures/figure";
import { animate, around, patch, scatter } from "../effect";

import { LYING } from "./lying";
import { RADIUS } from "./radius";

/** The colors of the sprouts and of the earth they come out of. */
const SPROUT: Palette = {
	o: "#142a1c",
	a: "#c4f078",
	b: "#64b048",
	c: "#2c6838",
	d: "#2c502c70",
	D: "#2c502c40",
};

/** Shoots with two leaves that lean one way and the other. */
export const sprouts = animate(LYING, SPROUT, (effect, frame) => {
	effect.mark(patch(RADIUS, "d", "D"));
	let feet = Array.from({ length: 8 }, (_, index) =>
		around(index / 8 + scatter(index, 2) * 0.05, index % 2 === 0 ? 14 : 6),
	);
	for (let [x, y] of feet.sort((one, other) => one[1] - other[1])) {
		let lean = Math.sin((frame / 4) * Math.PI * 2 + x) * 1.2;
		let tip: [number, number] = [x + lean, y - 6];
		effect.draw(limb(curve([[x, y], [x + lean * 0.3, y - 3], tip]), 1, 0.7, "bc"));
		effect.draw(
			ball(tip[0] - 2.4, tip[1] - 0.6, 2.6, 1.5, "ab"),
			ball(tip[0] + 2.4, tip[1] - 1, 2.6, 1.5, "ab"),
		);
	}
});
