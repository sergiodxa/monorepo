/**
 * The knot of light at an end of a beam, as wide as it is. One of the animations of the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, scatter } from "../effect";

import { arms } from "./arms";
import { ENERGY } from "./colors";
import { spark } from "./spark";

/** The knot of light at an end of a beam, as wide as it is. */
export function knot(width: number, isEnd: boolean): Animation {
	let radius = width * (isEnd ? 1.35 : 1);
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 6, rate: 20, loops: true },
		ENERGY,
		(effect, frame) => {
			let turn = frame / 6;
			effect.mark(ball(0, 0, radius, radius, "d"));
			effect.mark(
				...arms(
					isEnd ? 5 : 3,
					{
						from: radius * 0.2,
						to: radius * (frame % 2 === 0 ? 1 : 0.86),
						curl: isEnd ? 0.14 : 0.3,
						width: width * 0.24,
					},
					"E",
					turn,
				),
				...arms(
					isEnd ? 5 : 3,
					{ from: 0, to: radius * 0.74, curl: isEnd ? 0.14 : 0.3, width: width * 0.16 },
					"i",
					turn,
				),
				ball(0, 0, width * 0.52, width * 0.52, "wie"),
			);
			if (!isEnd) return;
			for (let index = 0; index < 4; index++) {
				let out = (turn + scatter(index, 33)) % 1;
				effect.mark(
					...spark(
						around(index / 4 + scatter(index, 34) * 0.2, radius * (0.4 + out * 0.6)),
						2.2 * (1.1 - out),
						"c",
					),
				);
			}
		},
	);
}
