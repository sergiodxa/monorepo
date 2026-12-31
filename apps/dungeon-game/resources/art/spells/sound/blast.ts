/**
 * A burst of sound for a distance: thick rings one inside the other, and the dust they lift. One of the
 * animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, puffs, rays, ring } from "../effect";

import { SOUND } from "./colors";

/** A burst of sound for a distance: thick rings one inside the other, and the dust they lift. */
export function blast(radius: number) {
	let size = radius * 2 + 12;
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 18, loops: false },
		SOUND,
		(effect, frame) => {
			let share = Math.min(1, (frame + 1) / 5);
			let fades = Math.max(0, frame - 4) / 3;
			let far = radius * (0.3 + share * 0.7);
			if (frame < 5) effect.mark(ball(0, 0, far * 0.96, far * 0.96, frame < 2 ? "h" : "D"));
			effect.mark(
				...puffs(
					18,
					far * 0.94,
					radius * 0.1 * (1.1 - fades * 0.8),
					fades > 0.3 ? "gG" : "hg",
					share,
				),
				ring(far, 4.4 * (1 - fades * 0.8), fades > 0.5 ? "g" : "t"),
				ring(far - 1.2, 1.6 * (1 - fades * 0.6), fades > 0.5 ? "h" : "w"),
				ring(far * 0.72, 3 * (1 - fades * 0.8), fades > 0.3 ? "g" : "y"),
				ring(far * 0.44, 2.4 * (1 - fades * 0.8), fades > 0.3 ? "G" : "t"),
			);
			if (frame < 5)
				effect.mark(...rays(14, far * 0.5, far * 0.88, 1.8, frame < 3 ? "w" : "i", share * 0.4));
			if (frame < 2) effect.mark(ball(0, 0, 10 - frame * 4, 10 - frame * 4, "wi"));
		},
	);
}
