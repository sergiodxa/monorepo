/**
 * Somebody with a standard who goes: the cloth comes apart in scraps that the air takes. One of the animations
 * of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, flat } from "../../creatures/figure";
import { animate, ring, scatter } from "../effect";

import { WAR } from "./colors";

/** Somebody with a standard who goes: the cloth comes apart in scraps that the air takes. */
export const falls: Animation = animate(
	{ width: 76, height: 76, anchor: [38, 60], frames: 9, rate: 13, loops: false },
	WAR,
	(effect, frame) => {
		let share = frame / 8;
		if (frame < 3)
			effect.mark(ball(0, -14, 11 - frame * 3, 15 - frame * 4, frame === 0 ? "h" : "g"));
		effect.mark(
			ring(8 + share * 18, 1.6 * (1.1 - share), share > 0.6 ? "G" : "r", 0.45, 7, share * 0.2),
		);
		for (let index = 0; index < 13; index++) {
			if (share > 0.65 && index % 3 === frame % 3) continue;
			let away = (scatter(index, 103) - 0.5) * 60 * share;
			let lift = -8 - scatter(index, 104) * 28 - share * 12 + share * share * 22;
			let turn = scatter(index, 105) * Math.PI + share * 7;
			let size = 3.4 * (1.15 - share * 0.8);
			let [dx, dy] = [Math.cos(turn) * size, Math.sin(turn) * size * 0.6];
			effect.draw(
				flat(
					[
						[away - dx, lift - dy],
						[away + dy, lift - dx * 0.5],
						[away + dx, lift + dy],
						[away - dy, lift + dx * 0.5],
					],
					"yrR"[index % 3]!,
				),
			);
		}
	},
);
