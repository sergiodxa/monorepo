/**
 * A rune on the floor that breathes while it waits. One of the animations of the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, ring } from "../effect";

import { RUNE } from "./colors";
import { glyph } from "./glyph";
import { GLYPHS } from "./glyphs";

/** A rune on the floor that breathes while it waits. */
export function waits(name: keyof typeof GLYPHS, radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 6, rate: 5, loops: true },
		RUNE,
		(effect, frame) => {
			let breath = Math.sin((frame / 6) * Math.PI * 2);
			effect.mark(
				ball(0, 0, radius, radius, "d"),
				ring(radius, 1.4, breath > 0 ? "b" : "B"),
				ring(radius - 2.4, 0.8, "g", 1, 8, frame / 48),
				...glyph(name, [0, 0], radius * 0.56, 1.7, "G"),
				...glyph(name, [0, 0], radius * 0.56, 1, breath > -0.4 ? "i" : "b"),
			);
		},
	);
}
