/**
 * A swell as wide as the gap to the next, so several side by side are a single crest: its face or its back.
 * One of the animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { flat, limb } from "../../creatures/figure";
import { WATER, animate } from "../effect";
import { drop } from "../marks/drop";

import { foamOn } from "./foam-on";
import { wake } from "./wake";

/** A swell as wide as the gap to the next, so several side by side are a single crest: its face or its back. */
export function crestOf(way: 1 | -1): Animation {
	return animate(
		{ width: 44, height: 58, anchor: [22, 44], frames: 4, rate: 10, loops: true },
		WATER,
		(effect, frame) => {
			let lift = Math.sin((frame / 4) * Math.PI * 2);
			let top = -25 - lift;
			let isFace = way > 0;
			wake(effect, frame, [0, way]);
			let wall: Point[] = [
				[-12, 5],
				[-15, -4],
				[-14, top + 7],
				[-9, top + 1],
				[0, top - 1],
				[9, top + 1],
				[14, top + 7],
				[15, -4],
				[12, 5],
				[0, 9],
			];
			effect.mark(flat(wall, isFace ? "J" : "j"));
			if (isFace) {
				effect.mark(
					flat(
						[
							[-14, top + 13],
							[-13, top + 6],
							[13, top + 6],
							[14, top + 13],
							[0, top + 17],
						],
						"K",
					),
					flat(
						[
							[-12, 5],
							[-15, -2],
							[0, -4],
							[15, -2],
							[12, 5],
							[0, 9],
						],
						"j",
					),
				);
			} else
				effect.mark(
					flat(
						[
							[-12, 5],
							[-15, -4],
							[0, -8],
							[15, -4],
							[12, 5],
							[0, 9],
						],
						"J",
					),
				);
			for (let line = 0; line < 4; line++) {
				let x = -10 + line * 6.6;
				let from = 4 - ((frame * 2.5 + line * 4) % 10);
				effect.mark(
					limb(
						[
							[x, from],
							[x + 0.6, from - 9],
						],
						0.6,
						0.4,
						"i",
					),
				);
			}
			let crest = [-12, -7, -2, 3, 8, 12.5].map((x): Point => [
				x,
				top + (isFace ? 3 : 0) + Math.abs(x) * 0.12,
			]);
			effect.draw(...foamOn(crest, isFace ? 3.6 : 2.8, frame, 84));
			if (!isFace) return;
			effect.draw(
				...foamOn(
					[
						[-11, 9],
						[-5, 10],
						[1, 9],
						[7, 10],
						[12, 9],
					],
					3.2,
					frame,
					86,
				),
			);
			effect.draw(
				...drop([-7, top + 12 + frame * 3], 1.4),
				...drop([6, top + 11 + ((frame + 2) % 4) * 3], 1.4),
			);
		},
	);
}
