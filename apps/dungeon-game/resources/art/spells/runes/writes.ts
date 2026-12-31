/**
 * The rune the valkyrie writes under a foe, which shines as far as it slows. One of the animations of the
 * magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, ring } from "../effect";

import { RUNE } from "./colors";
import { glyph } from "./glyph";

/** The rune the valkyrie writes under a foe, which shines as far as it slows. */
export function writes(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 8, loops: true },
		RUNE,
		(effect, frame) => {
			let breath = Math.sin((frame / 8) * Math.PI * 2);
			effect.mark(
				ball(0, 0, radius, radius, "D"),
				ring(radius, 1.6, breath > 0 ? "i" : "b"),
				ring(radius - 3.4, 0.9, "g", 1, 16, frame / 128),
				...glyph("elk", [0, 0], radius * 0.56, 2.2, "G"),
				...glyph("elk", [0, 0], radius * 0.56, 1.1, breath > -0.4 ? "i" : "b"),
			);
			for (let index = 0; index < 4; index++) {
				let at = around(index / 4 + 0.125, radius * 0.76);
				effect.mark(...glyph("torch", at, 2.6, 0.7, breath > 0 ? "b" : "B"));
			}
		},
	);
}
