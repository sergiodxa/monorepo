/**
 * The cry: arcs that leave the character to every side, each behind the other, and the dust they lift. One of
 * the animations of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, puffs, rays, ring } from "../effect";

import { WAR } from "./colors";
import { scraps } from "./scraps";

/** The cry: arcs that leave the character to every side, each behind the other, and the dust they lift. */
export const shout = animate(
	{ width: 112, height: 104, anchor: [56, 52], frames: 7, rate: 18, loops: false },
	WAR,
	(effect, frame) => {
		let share = (frame + 1) / 7;
		let far = 48 * Math.min(1, 0.35 + share * 0.65);
		let [front, behind] = [share > 0.7 ? "r" : "y", share > 0.55 ? "G" : "r"];
		if (frame < 3) effect.mark(ball(0, 0, 22 - frame * 5, 20 - frame * 5, frame === 0 ? "h" : "g"));
		if (share < 0.95) effect.mark(...puffs(14, far - 5, 5 * (1.15 - share), "gG", share));
		for (let wave = 0; wave < 3; wave++) {
			let radius = far - wave * 10;
			if (radius < 8 || share + wave * 0.12 > 1.04) continue;
			let key = wave === 0 ? front : behind;
			effect.mark(ring(radius, 3 - wave * 0.7 - share, key, 0.94, 8, wave * 0.06 + share * 0.05));
		}
		if (frame < 4)
			effect.mark(...rays(12, 10 + frame * 6, 26 + frame * 6, 2.2 - frame * 0.4, "y", 0.5));
		effect.mark(...scraps(16, 46, share, 91));
	},
);
