/**
 * The ribs out and closed over the slab, which then sink. One of the effects of the slabs of bone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, curve, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { BONES } from "./colors";
import { RIBS } from "./ribs-parts";

/** The ribs out and closed over the slab, which then sink. */
export const ribs = animate(
	{ width: 56, height: 52, anchor: [28, 34], frames: 6, rate: 12, loops: false },
	BONES,
	(effect, frame) => {
		let high = [0.7, 1, 1, 0.86, 0.5, 0.2][frame]!;
		for (let index = 0; index < RIBS.count; index++) {
			let turn = ((index + 0.5) / RIBS.count) * Math.PI * 2 - Math.PI;
			let [x, y] = [Math.cos(turn) * RIBS.across, Math.sin(turn) * RIBS.down];
			let bend = curve([
				[x, y],
				[x * 1.16, y - 11 * high],
				[x * 0.7, y - 20 * high],
			]);
			effect.mark(ball(x, y + 1, 3.6, 1.6, "d"));
			effect.draw(limb(bend, 2.1, 0.7, "abc"));
		}
	},
);
