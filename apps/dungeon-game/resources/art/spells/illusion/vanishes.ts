/**
 * An illusion that comes apart: rose smoke that opens and climbs, with the glints of a broken mirror. One of
 * the animations of the magic of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { animate, around, puffs } from "../effect";

import { ILLUSION } from "./colors";
import { glint } from "./glint";

/** An illusion that comes apart: rose smoke that opens and climbs, with the glints of a broken mirror. */
export const VANISHES: Animation = animate(
	{ frames: 8, rate: 14, loops: false, width: 52, height: 52, anchor: [26, 38] },
	ILLUSION,
	(effect, frame) => {
		let share = frame / 7;
		if (share < 0.8) {
			let tones = share > 0.55 ? "gG" : "pPV";
			let clouds = puffs(7, 4 + share * 13, 6.5 * (1 - share * 0.7), tones, share * 0.4);
			let up = clouds.map(
				(cloud): Shape =>
					(x, y) =>
						cloud(x, y + 11 + share * 7),
			);
			if (share > 0.55) effect.mark(...up);
			else effect.draw(...up);
		}
		for (let piece = 0; piece < 8; piece++) {
			let [x, y] = around(piece / 8 + 0.06, 6 + share * 17);
			effect.mark(glint(x, y - 11, 4 * (1 - share * 0.75), piece % 2 === 0 ? "c" : "w"));
		}
	},
);
