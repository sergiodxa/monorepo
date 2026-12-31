/**
 * The gold and the dust that fly as it breaks. One of the effects of the chandeliers of the castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { GOLD } from "./colors";

/** The gold and the dust that fly as it breaks. */
export const chandelierBreaks = animate(
	{ width: 72, height: 48, anchor: [36, 30], frames: 5, rate: 14, loops: false },
	GOLD,
	(effect, frame) => {
		let far = 9 + frame * 5;
		for (let index = 0; index < 9; index++) {
			let turn = (index / 9) * Math.PI * 2 + 0.3;
			let [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far * 0.5 - (4 - frame) * 1.6];
			let size = 3.2 - frame * 0.5;
			if (index % 3 === 0) effect.mark(ball(x, y, size, size, "r"));
			else effect.draw(ball(x, y, size, size * 0.8, "ab"));
		}
	},
);
