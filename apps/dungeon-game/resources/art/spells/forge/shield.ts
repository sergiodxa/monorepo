/**
 * A shield turned to each side of the character, from the right and clockwise: its face in front of them, its
 * straps behind and its rim at the sides. One of the animations of the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, flat, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { FORGE } from "./colors";

/** The frames a turn of the shield takes. */
export const SHIELD_FRAMES = 16;

/**
 * A shield turned to each side of the character, from the right and clockwise: its face in front of them, its
 * straps behind and its rim at the sides.
 */
export const shield = animate(
	{
		width: 24,
		height: 28,
		anchor: [12, 14],
		frames: SHIELD_FRAMES,
		rate: SHIELD_FRAMES,
		loops: true,
	},
	FORGE,
	(effect, frame) => {
		let angle = (frame / SHIELD_FRAMES) * Math.PI * 2;
		let isFace = Math.sin(angle) >= 0;
		let wide = 0.26 + Math.abs(Math.sin(angle)) * 0.74;
		let outline = (size: number): Point[] =>
			(
				[
					[-7, -8],
					[0, -9.5],
					[7, -8],
					[7, 0],
					[4.5, 5.5],
					[0, 10],
					[-4.5, 5.5],
					[-7, 0],
				] as const
			).map(([x, y]): Point => [x * size * wide, y * size]);
		let half = (side: number, size: number, key: string): Shape => {
			let whole = flat(outline(size), key);
			return Object.assign(
				((x, y) => (x * side >= 0 ? whole(x, y) : null)) as Shape,
				whole.box === undefined ? {} : { box: whole.box },
			);
		};
		effect.draw(flat(outline(1), isFace ? "f" : "R"));
		if (isFace) {
			effect.mark(half(-1, 0.78, "s"), half(1, 0.78, "m"));
			effect.mark(
				limb(
					[
						[0, -6],
						[0, 6.5],
					],
					1.1 * wide + 0.3,
					0.6,
					"r",
				),
				limb(
					[
						[-5 * wide, -2],
						[5 * wide, -2],
					],
					1.1,
					1.1,
					"r",
				),
				ball(0, -2, 2 * wide, 2, "f"),
			);
		} else {
			effect.mark(half(-1, 0.8, "b"), half(1, 0.8, "B"));
			effect.mark(
				limb(
					[
						[-4 * wide, -3],
						[4 * wide, -3],
					],
					0.8,
					0.8,
					"M",
				),
				limb(
					[
						[-3 * wide, 2.5],
						[3 * wide, 2.5],
					],
					0.8,
					0.8,
					"M",
				),
			);
		}
	},
);
