/**
 * The plates that shut on whoever a magnet has drawn, and the blow they give, of a radius. One of the
 * animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, around, rays, ring } from "../effect";

import { METAL } from "./colors";
import { sparks } from "./sparks";

/** The plates that shut on whoever a magnet has drawn, and the blow they give, of a radius. */
export function clash(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 8);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 7, rate: 18, loops: false },
		METAL,
		(effect, frame) => {
			let share = frame / 6;
			let open = 0.45 + Math.sqrt(share) * 0.55;
			effect.mark(
				ball(0, 0, radius * open, radius * open, share < 0.5 ? "d" : "D"),
				ring(radius * open, 3.2 * (1.1 - share) + 0.6, share < 0.7 ? "g" : "G"),
				ring(radius * open - 1, 1.4 * (1.1 - share) + 0.4, share < 0.7 ? "w" : "h"),
			);
			effect.mark(...sparks(14, radius * 0.2, radius * 0.96, share, 47));
			if (frame < 2) {
				for (let side of [0, 0.5]) {
					let apart = frame === 0 ? radius * 0.3 : 0;
					let [across, down] = around(side, apart);
					let jaw = Array.from({ length: 7 }, (_, step): Point => {
						let [x, y] = around(side - 0.2 + (step / 6) * 0.4, radius * 0.5);
						return [x + across, y + down];
					});
					effect.draw(limb(jaw, radius * 0.13, radius * 0.13, "smM"));
					effect.mark(...jaw.map(([x, y]) => ball(x, y, 1, 1, "w")));
				}
				if (frame === 1) effect.mark(...rays(8, 0, radius * 0.4, radius * 0.1, "w", 0.06));
				return;
			}
			let shards = 6;
			for (let index = 0; index < shards; index++) {
				let far = radius * (0.24 + share * 0.5);
				let [x, y] = around((index + 0.5) / shards, far);
				let turn = ((index + 0.5) / shards) * Math.PI * 2 + share * 1.6;
				let long = radius * 0.24 * (1.12 - share * 0.8);
				let corner = (along: number, across: number): Point => [
					x + Math.cos(turn) * along * long - Math.sin(turn) * across * long,
					y + Math.sin(turn) * along * long + Math.cos(turn) * across * long,
				];
				if (frame > 5) continue;
				effect.draw(
					flat([corner(-1.1, 0), corner(0.3, -0.8), corner(1, 0), corner(0.3, 0.8)], "m"),
					flat([corner(-1.1, 0), corner(0.3, -0.8), corner(1, 0)], "s"),
				);
			}
			if (frame < 3) {
				effect.mark(
					...rays(8, 0, radius * (0.6 - share * 0.5), radius * 0.12, "w", 0.06),
					ball(0, 0, radius * (0.3 - share * 0.3), radius * (0.3 - share * 0.3), "w"),
				);
			}
		},
	);
}
