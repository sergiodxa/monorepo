/**
 * What the detail of the Temple of Serpents and its monsters are drawn with, by name: heads of stone that look out of the
 * walls, with their eyes dark or lit, and the crust of whoever turns to stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../../spells/effect";
import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, around } from "../../spells/effect";

/** The colors of the heads: ivory gone gray, the venom in their mouth and the light of their eyes. */
const HEAD: Palette = {
	o: "#14111d",
	a: "#e8dcc0",
	b: "#b0a08c",
	c: "#746860",
	k: "#2c2028",
	x: "#ffe860",
	y: "#fffbd0",
	v: "#a8f050",
	r: "#ff7040",
};

/** The colors of what turned to stone. */
const STONE: Palette = { o: "#24242c", a: "#d8d8dc", b: "#a0a0a8", c: "#686874" };

/** A head that looks out of a wall to one side, with its mouth open. */
function head(side: 1 | -1, isLit: boolean): Animation {
	return animate(
		{ width: 32, height: 26, anchor: [16, 13], frames: 2, rate: 10, loops: true },
		HEAD,
		(effect, frame) => {
			let at = (x: number, y: number) => [x * side, y] as const;
			effect.draw(limb([at(-7, 0), at(-1, -0.4)], 7, 6, "abc"));
			effect.draw(
				flat([at(-1, -6), at(8.6, -3.6), at(9.4, -0.6), at(-1, 0)], "a"),
				flat([at(-1, 1.6), at(7, 3), at(6.6, 5), at(-1, 6)], "b"),
			);
			effect.mark(
				flat([at(-0.6, -0.6), at(8, -0.8), at(6.4, 3), at(-0.6, 2.4)], isLit ? "v" : "k"),
			);
			effect.mark(flat([at(5.6, -0.8), at(7.6, -0.8), at(6.4, 2)], "y"));
			effect.mark(ball(...at(2.4, -4), 2, 1.7, isLit ? "x" : "k"));
			if (isLit) effect.mark(ball(...at(2.4, -4), 0.9 + frame * 0.4, 0.9 + frame * 0.4, "y"));
			effect.mark(ball(...at(-3, -7), 2.4, 1.6, isLit ? "r" : "c"));
		},
	);
}

/** The effects. */
export const SERPENTS_EFFECTS: StyleEffects = {
	"serpents/head-right": head(1, false),
	"serpents/head-left": head(-1, false),
	"serpents/head-right-lit": head(1, true),
	"serpents/head-left-lit": head(-1, true),
	/** The stone that closes around the feet of whoever looked back. */
	"serpents/crust": animate(
		{ width: 44, height: 40, anchor: [22, 30], frames: 4, rate: 12, loops: false },
		STONE,
		(effect, frame) => {
			let high = [0.3, 0.7, 1, 1][frame]!;
			for (let index = 0; index < 7; index++) {
				let [x, y] = around((index + 0.5) / 7, 12, 0.5);
				let tall = (7 + (index % 3) * 3) * high;
				effect.draw(
					flat(
						[
							[x - 3.4, y + 1.6],
							[x - 1 + x * 0.12, y - tall],
							[x + 3.4, y + 1.6],
						],
						"b",
					),
					flat(
						[
							[x - 3.4, y + 1.6],
							[x - 1 + x * 0.12, y - tall],
							[x - 0.4, y + 1.6],
						],
						"a",
					),
				);
			}
		},
	),
};
