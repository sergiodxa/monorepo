/**
 * A flash that opens in arms that curl, of a size. One of the animations of the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around } from "../effect";

import { arms } from "./arms";
import { ENERGY } from "./colors";
import { spark } from "./spark";

/** A flash that opens in arms that curl, of a size. */
export function flash(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 6, rate: 20, loops: false },
		ENERGY,
		(effect, frame) => {
			let share = frame / 5;
			let open = Math.sqrt(share);
			effect.mark(
				ball(
					0,
					0,
					radius * (0.45 + open * 0.4),
					radius * (0.45 + open * 0.4),
					share < 0.6 ? "g" : "D",
				),
			);
			effect.mark(
				...arms(
					5,
					{
						from: radius * share * 0.55,
						to: radius * (0.6 + open * 0.38),
						curl: 0.16,
						width: radius * 0.17 * (1.15 - share),
					},
					share < 0.4 ? "e" : "E",
					share * 0.4,
				),
			);
			if (frame < 3)
				effect.mark(
					ball(0, 0, radius * (0.42 - frame * 0.1), radius * (0.42 - frame * 0.1), "wie"),
				);
			for (let index = 0; index < 6; index++) {
				let at = around((index + 0.4) / 6 + share * 0.05, radius * (0.35 + open * 0.55));
				effect.mark(...spark(at, radius * 0.17 * (1.1 - share), index % 2 === 0 ? "c" : "w"));
			}
		},
	);
}
