/**
 * The bubbles of gas of the Swamp: the hole they come out of, the bubble as it drifts and as it trembles, and the green
 * cloud it bursts into.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball } from "../../creatures/figure";
import { animate, puffs, ring } from "../../spells/effect";

/** The colors of the gas, whose inside lets the room be seen, and of the mud. */
const GAS: Palette = {
	o: "#1c2c14",
	a: "#f4ffc0",
	b: "#c0e85c",
	c: "#7cb43c",
	d: "#98d04870",
	e: "#c8f07090",
	m: "#8c7050",
	n: "#3a2f30",
	r: "#ff9c50",
};

/** The effects of the bubbles. */
export const BUBBLE_EFFECTS: StyleEffects = {
	/** The hole, whose rim breathes. */
	"swamp/vent": animate(
		{ width: 24, height: 14, anchor: [12, 7], frames: 4, rate: 3, loops: true },
		GAS,
		(effect, frame) => {
			let open = 4.6 + (frame % 2) * 0.6;
			effect.draw(ball(0, 0, 8.4, 4.6, "mn"));
			effect.mark(ball(0, 0.4, open, 2.2, "o"), ball(-1 + frame, 0, 1, 0.8, "b"));
		},
	),
	/** A bubble that wobbles as it drifts. */
	"swamp/bubble": animate(
		{ width: 28, height: 28, anchor: [14, 14], frames: 4, rate: 5, loops: true },
		GAS,
		(effect, frame) => {
			let [wide, tall] = [
				[9, 9.6],
				[9.4, 9],
				[9.8, 8.6],
				[9.4, 9],
			][frame] as [number, number];
			effect.draw(ball(0, 0, wide, tall, "c"), ball(0, 0, wide - 1.4, tall - 1.4, "d"));
			effect.mark(ball(-3.4, -3.8, 2.2, 1.6, "a"), ball(3.6, 3.4, 1.4, 1.2, "b"));
		},
	),
	/** The same one about to burst: brighter, with an orange rim, and shaking. */
	"swamp/bubble-late": animate(
		{ width: 32, height: 32, anchor: [16, 16], frames: 2, rate: 14, loops: true },
		GAS,
		(effect, frame) => {
			let swell = 10.4 + frame;
			effect.draw(ball(0, 0, swell, swell, "r"), ball(0, 0, swell - 1.8, swell - 1.8, "e"));
			effect.mark(ball(-3.8, -4.2, 2.4, 1.8, "a"), ball(3.8, 3.6, 1.6, 1.4, "a"));
		},
	),
	/** The cloud it leaves as it bursts. */
	"swamp/burst": animate(
		{ width: 60, height: 60, anchor: [30, 30], frames: 6, rate: 13, loops: false },
		GAS,
		(effect, frame) => {
			let far = [5, 9, 12, 14, 15, 16][frame]!;
			let size = [7, 8, 7.6, 6, 4, 2][frame]!;
			effect.draw(
				...puffs(9, far, size, "abc", frame * 0.06),
				...puffs(5, far * 0.4, size * 0.9, "abc", 0.3),
			);
			if (frame < 3) effect.mark(ring(10 + frame * 5, 1.4, "a"));
		},
	),
};
