/**
 * The ribs that rise around a slab of the catacombs, and the way they shake under the floor before they do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, curve, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of the bones and of the dust they raise. */
const BONES: Palette = { o: "#1a141c", a: "#fff4d4", b: "#d8c498", c: "#94785c", d: "#b0a88c" };

/** How many ribs there are around a slab, and how far from its middle they come out. */
const RIBS = { count: 8, across: 18, down: 12 } as const;

/** The effects. */
export const BONE_SLAB_EFFECTS: StyleEffects = {
	/** The points of the ribs that show and shake around the slab, to warn how far they will reach. */
	"catacombs/ribs-coming": animate(
		{ width: 56, height: 52, anchor: [28, 34], frames: 4, rate: 14, loops: true },
		BONES,
		(effect, frame) => {
			for (let index = 0; index < RIBS.count; index++) {
				let turn = ((index + 0.5) / RIBS.count) * Math.PI * 2;
				let shake = (index + frame) % 2 === 0 ? -0.8 : 0.8;
				let [x, y] = [Math.cos(turn) * RIBS.across + shake, Math.sin(turn) * RIBS.down];
				effect.mark(ball(x, y + 1, 3, 1.4, "d"));
				effect.draw(
					limb(
						[
							[x, y],
							[x, y - 3 - (frame % 2)],
						],
						1.4,
						0.6,
						"ab",
					),
				);
			}
		},
	),
	/** The ribs out and closed over the slab, which then sink. */
	"catacombs/ribs": animate(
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
	),
};
