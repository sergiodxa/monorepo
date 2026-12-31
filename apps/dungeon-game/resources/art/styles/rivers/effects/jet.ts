/**
 * The jet: it bursts out as a fountain of tongues that part and fall to both sides, and sinks into drops. One
 * of the effects of the Rivers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

import { MOLTEN } from "./colors";

/** The tongues of a jet, those behind first: how far each leans to a side and how high it reaches. */
const TONGUES = [
	[-24, 25],
	[25, 28],
	[-13, 40],
	[15, 36],
	[3, 48],
] as const;

/** The jet: it bursts out as a fountain of tongues that part and fall to both sides, and sinks into drops. */
export const jet = animate(
	{ width: 64, height: 66, anchor: [32, 54], frames: 7, rate: 10, loops: false },
	MOLTEN,
	(effect, frame) => {
		let force = [0.6, 0.95, 1, 0.96, 0.8, 0.45, 0.15][frame]!;
		let open = 0.5 + frame * 0.12;
		effect.draw(ball(0, 0, 15, 5, "rRk"));
		for (let [index, [lean, tall]] of TONGUES.entries()) {
			let up = tall * force * (0.9 + ((index + frame) % 3) * 0.08);
			let out = lean * open;
			let tongue = [
				[lean * 0.2, 0],
				[out * 0.45, -up * 0.6],
				[out * 0.8, -up],
				[out * 1.1, -up * (1.02 - Math.abs(lean) * 0.012)],
			] as const;
			effect.draw(limb(tongue, 5, 0.6, "r"));
			effect.mark(limb(tongue.slice(0, 3), 3, 0.4, "y"));
			if (frame < 5) effect.mark(limb(tongue.slice(0, 2), 1.4, 0.4, "w"));
		}
		for (let drop = 0; drop < 14; drop++) {
			let side = drop % 2 === 0 ? 1 : -1;
			let far = 5 + (frame + 1) * (1.4 + scatter(drop, 33) * 2.2);
			let rise = 16 + scatter(drop, 34) * 26 - frame * frame * (0.5 + scatter(drop, 35));
			if (rise < -3 || far > 28) continue;
			effect.draw(ball(side * far, -rise, 1.4, 1.6, drop % 3 === 0 ? "y" : "r"));
		}
	},
);
