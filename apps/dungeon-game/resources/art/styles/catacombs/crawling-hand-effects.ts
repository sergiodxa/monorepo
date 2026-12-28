/**
 * What shows of the Crawling Hand while it waits: five fingertips that come out of the snow and sink again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of the snow, and those of the stone under it. */
const SNOW: Palette = {
	o: "#1d1626",
	w: "#ffffff",
	s: "#dcecf8",
	S: "#a8c4e0",
	a: "#c8ecf8",
	b: "#7cb0d4",
	c: "#44689c",
	x: "#fff0a0",
};

/** Where each fingertip comes out, from the thumb on, and how high it reaches. */
const TIPS = [
	[-9, 2, 2.6],
	[-5, -1.6, 4],
	[-0.6, -2, 4],
	[3.8, -1.8, 4],
	[7.8, 0.4, 3.6],
] as const;

/** The effects of the Crawling Hand. */
export const CRAWLING_HAND_EFFECTS: StyleEffects = {
	/** The five rise and sink together, each out of a small heap of snow. */
	"catacombs/crawling-hand-hidden": animate(
		{ width: 32, height: 22, anchor: [16, 14], frames: 6, rate: 5, loops: true },
		SNOW,
		(effect, frame) => {
			let up = 0.55 + Math.sin((frame / 6) * Math.PI) * 0.45;
			effect.mark(ball(0, 1.6, 13, 4.6, "S"), ball(-0.6, 1, 12, 4, "s"));
			for (let [x, y, tall] of TIPS) {
				let top = y - tall * up;
				effect.draw(
					limb(
						[
							[x, y + 1],
							[x, top],
						],
						1.7,
						1.5,
						"abc",
					),
				);
				effect.mark(ball(x, top - 0.2, 0.9, 1, "x"));
				effect.mark(ball(x + 0.2, y + 1.8, 2.7, 1.3, "S"), ball(x - 0.2, y + 1.4, 2.4, 1, "w"));
			}
		},
	),
};
