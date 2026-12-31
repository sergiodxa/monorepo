/**
 * A net that opens as it falls, thrown out from its middle and turning until it is flat. One of the animations
 * of the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WEB } from "~/app/services/game/magic/branches/threads/balance";

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, ring } from "../effect";

import { THREAD } from "./colors";
import { drawNet } from "./draw-net";

/** A net that opens as it falls, thrown out from its middle and turning until it is flat. */
export const opens: Animation = animate(
	{ width: 66, height: 66, anchor: [33, 33], frames: 6, rate: 18, loops: false },
	THREAD,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		let far = WEB.radius * Math.sqrt(share);
		drawNet(effect, far, 0.5 + (1 - share) * 1.6, -1);
		effect.mark(ring(far + 2, 2.4 * (1.1 - share), "h"));
		for (let index = 0; index < 8; index++) {
			let [x, y] = around((index + 0.5) / 8, far + 3);
			if (frame < 5) effect.mark(ball(x, y - 6 * Math.sin(share * Math.PI), 1, 1, "y"));
		}
	},
);
