/**
 * What the valkyrie gives back: signs and feathers of light that go up around the character. One of the
 * animations of the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate, ring } from "../effect";

import { RUNE } from "./colors";
import { feather } from "./feather";
import { glyph } from "./glyph";

/** What the valkyrie gives back: signs and feathers of light that go up around the character. */
export const mended: Animation = animate(
	{ width: 48, height: 60, anchor: [24, 46], frames: 10, rate: 12, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 9;
		effect.mark(ring(10 + share * 9, 2.2 * (1 - share) + 0.4, share < 0.6 ? "i" : "g", 0.6));
		for (let index = 0; index < 8; index++) {
			let life = share * 1.4 - index * 0.05;
			if (life <= 0 || life >= 1) continue;
			let x = Math.cos(index * 2.4) * 14;
			let y = Math.sin(index * 2.4) * 5 - life * 32;
			if (index % 2 === 0) {
				effect.draw(...glyph("elk", [x, y], 3.6 * Math.sin(life * Math.PI) + 0.6, 0.8, "w"));
				continue;
			}
			effect.draw(feather([x, y], Math.sin(life * 5 + index), 2.6, "i"));
		}
	},
);
