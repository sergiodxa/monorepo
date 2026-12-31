/**
 * The frozen floor, with the light that crosses it. One of the animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { limb } from "../../creatures/figure";
import { ICE, animate, around, patch, scatter, splinter } from "../effect";

import { flake } from "./flake";

/** The frozen floor, with the light that crosses it. */
export const ground = animate(
	{ width: 64, height: 64, anchor: [32, 32], frames: 4, rate: 4, loops: true },
	ICE,
	(effect, frame) => {
		effect.mark(patch(30, "g", "h"));
		let lines: Point[][] = [
			[
				[-22, -6],
				[-8, -10],
				[2, -3],
				[16, -8],
				[24, -4],
			],
			[
				[2, -3],
				[-3, 9],
				[4, 20],
			],
			[
				[-8, -10],
				[-6, -22],
			],
			[
				[-3, 9],
				[-16, 15],
			],
			[
				[16, -8],
				[14, 8],
				[21, 14],
			],
		];
		effect.mark(
			...lines.map((joints) => limb(joints, 0.5, 0.4, "j")),
			...lines.map((joints) =>
				limb(
					joints.map(([x, y]): Point => [x, y - 0.8]),
					0.4,
					0.3,
					"w",
				),
			),
		);
		let glints: Point[] = [
			[-14, 3],
			[9, -18],
			[8, 12],
			[-4, -16],
		];
		effect.mark(...flake(glints[frame]!, 2.6), ...flake(glints[(frame + 2) % 4]!, 1.2));
		for (let index = 0; index < 9; index++)
			effect.draw(
				...splinter(
					[around(index / 9, 27)[0], around(index / 9, 27)[1] - 1.5],
					-0.25 + (scatter(index, 6) - 0.5) * 0.12,
					3 + scatter(index, 8) * 1.6,
					1.5,
					"i",
					"j",
				),
			);
	},
);
