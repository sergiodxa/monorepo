/**
 * What moves around the elementals that fight on their own: the dark one of shadow waits in, with its eyes open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of the pool of dark and of the eyes in it. */
const POOL: Palette = {
	o: "#120c1c",
	a: "#54407c",
	b: "#342858",
	c: "#1c1434",
	x: "#ff5040",
};

/** How open its eyes are in each frame: they shut for a moment now and then. */
const OPEN = [1, 1, 1, 1, 1, 1, 1, 0, 1, 1];

/** The effects of the elementals. */
export const ELEMENTALS_EFFECTS: StyleEffects = {
	/** A pool of dark that breathes, with two red eyes that blink. */
	"elementals/shadow-hidden": animate(
		{ width: 34, height: 18, anchor: [17, 12], frames: 10, rate: 5, loops: true },
		POOL,
		(effect, frame) => {
			let swell = Math.sin((frame / 10) * Math.PI * 2) * 0.8;
			effect.draw(ball(0, 0, 12 + swell, 4.6, "bc"));
			effect.mark(ball(-1, 0.6, 7 + swell, 2.4, "c"));
			if (OPEN[frame] === 0) return;
			for (let side of [-1, 1]) effect.mark(ball(side * 3.4, -0.4, 1.4, 1, "x"));
		},
	),
};
