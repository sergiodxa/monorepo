/**
 * The wind a being of air drags foes in with: arms that close on it. One of the animations of the magic of
 * wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WIND, animate } from "../effect";

import { carried } from "./carried";
import { swirl } from "./swirl";

/** The wind a being of air drags foes in with: arms that close on it. */
export const gathering = animate(
	{ width: 136, height: 136, anchor: [68, 68], frames: 6, rate: 16, loops: true },
	WIND,
	(effect, frame) => {
		let spin = frame / 6;
		effect.mark(swirl(64, { arms: 5, from: 0.3, spin, twist: 1.3 }));
		effect.mark(...carried(62, 18, spin));
	},
);
