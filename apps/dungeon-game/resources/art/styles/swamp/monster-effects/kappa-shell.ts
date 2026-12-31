/**
 * The shell as it rolls, with its plates going around. One of the effects of the monsters of the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of the shell of the kappa. */
const SHELL: Palette = { o: "#1c1c24", a: "#e8b870", b: "#a8703c", c: "#643c30", d: "#ffe088" };

/** The shell as it rolls, with its plates going around. */
export const kappaShell = animate(
	{ width: 36, height: 32, anchor: [18, 26], frames: 4, rate: 16, loops: true },
	SHELL,
	(effect, frame) => {
		effect.draw(ball(0, -9, 13, 12, "abc"));
		for (let plate = 0; plate < 3; plate++) {
			let across = ((plate * 9 + frame * 2.25) % 27) - 13.5;
			let half = 3.6 * Math.sqrt(Math.max(0.05, 1 - (across / 14) ** 2));
			effect.mark(ball(across * 0.86, -10, half, 5.6, "c"));
			effect.mark(ball(across * 0.86 - 0.4, -10.6, half * 0.7, 4.2, "ab"));
		}
		effect.mark(ball(0, 1, 12, 1.6, "c"), ball(0, 0.4, 12, 1.4, "d"));
	},
);
