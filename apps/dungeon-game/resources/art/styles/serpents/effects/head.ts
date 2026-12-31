/**
 * A head that looks out of a wall to one side, with its mouth open. One of the effects of the serpents.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../../../spells/effect";
import type { Palette } from "../../../sprite";

import { ball, flat, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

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

/** A head that looks out of a wall to one side, with its mouth open. */
export function head(side: 1 | -1, isLit: boolean): Animation {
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
