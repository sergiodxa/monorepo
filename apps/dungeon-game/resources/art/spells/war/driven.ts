/**
 * A banner that comes down on a place: the wave it sends and the stones it lifts. One of the animations of the
 * magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, puffs, rays, ring } from "../effect";

import { WAR } from "./colors";
import { scraps } from "./scraps";

/** A banner that comes down on a place: the wave it sends and the stones it lifts. */
export const driven = animate(
	{ width: 76, height: 76, anchor: [38, 42], frames: 6, rate: 16, loops: false },
	WAR,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		if (frame < 2) effect.mark(...rays(9, 3, 26 - frame * 5, 2.4, frame === 0 ? "w" : "y", 0.25));
		effect.mark(
			ring(32 * Math.min(1, 0.4 + share * 0.6), 3 - share * 1.8, share > 0.6 ? "g" : "r", 0.94),
		);
		if (share < 0.95) effect.mark(...puffs(10, 12 + share * 12, 4.4 * (1.12 - share), "hg", share));
		effect.mark(...scraps(12, 30, share, 98));
	},
);
