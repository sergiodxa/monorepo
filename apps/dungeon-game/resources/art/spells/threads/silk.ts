/**
 * The silk the giant spider leaves: a loose net, torn here and there. One of the animations of the magic of
 * threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILK } from "~/app/services/game/magic/branches/threads/balance";

import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around, patch, scatter } from "../effect";

import { THREAD } from "./colors";
import { hangs } from "./hangs";

/** The silk the giant spider leaves: a loose net, torn here and there. */
export const silk: Animation = animate(
	{ width: 54, height: 54, anchor: [27, 27], frames: 4, rate: 4, loops: true },
	THREAD,
	(effect, frame) => {
		effect.mark(patch(SILK.radius, "D", "D"));
		let turns = Array.from({ length: 7 }, (_, index) => (index + scatter(index, 41) * 0.7) / 7);
		for (let [index, turn] of turns.entries()) {
			let far = SILK.radius * (0.8 + scatter(index, 42) * 0.2);
			effect.mark(limb([[0, 0], around(turn, far)], 0.4, 0.4, index === frame ? "i" : "h"));
			let next = index === 6 ? turns[0]! + 1 : turns[index + 1]!;
			for (let share of [0.4, 0.75]) {
				let [from, to] = [around(turn, far * share), around(next, SILK.radius * share * 0.92)];
				if (scatter(index, share * 100) > 0.2) effect.mark(hangs(from, to, 0.8, 0.4, "h"));
			}
		}
		for (let index = 0; index < 5; index++) {
			let [x, y] = around(index / 5 + 0.13, SILK.radius * (0.35 + scatter(index, 44) * 0.5));
			effect.mark(ball(x, y, 1, 1, index === frame ? "w" : "y"));
		}
	},
);
