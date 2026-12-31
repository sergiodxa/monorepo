/**
 * A rune about to go off: its light fills it, and a ring opens as far as it will reach. One of the animations
 * of the magic of runes.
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

/** A rune about to go off: its light fills it, and a ring opens as far as it will reach. */
export function lit(name: keyof typeof GLYPHS, radius: number, reach: number): Animation {
	let size = Math.ceil(reach * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 6, rate: 12, loops: false },
		RUNE,
		(effect, frame) => {
			let share = (frame + 1) / 6;
			effect.mark(
				ball(0, 0, reach * share, reach * share, "D"),
				ring(reach * share, 1.4, "h", 1, 14, share / 6),
				ball(0, 0, radius, radius, "d"),
				ball(0, 0, radius * share, radius * share, "g"),
				ring(radius, 1.8, frame % 2 === 0 ? "w" : "b"),
				...glyph(name, [0, 0], radius * 0.6, 1.9, "b"),
				...glyph(name, [0, 0], radius * 0.6, 1.1, "w"),
			);
		},
	);
}
