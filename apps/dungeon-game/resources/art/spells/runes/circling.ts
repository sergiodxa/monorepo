/**
 * The ring around the character: signs that turn between two circles, and light that climbs from its edge. One
 * of the animations of the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { limb } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { RUNE } from "./colors";
import { glyph } from "./glyph";
import { GLYPHS } from "./glyphs";

/** The ring around the character: signs that turn between two circles, and light that climbs from its edge. */
export function circling(radius: number): Animation {
	let [width, height] = [Math.ceil(radius * 2 + 10), Math.ceil(radius * 2 + 24)];
	let anchor: Point = [width / 2, height / 2 + 7];
	let names = Object.keys(GLYPHS) as Array<keyof typeof GLYPHS>;
	return animate(
		{ width, height, anchor, frames: 12, rate: 10, loops: true },
		RUNE,
		(effect, frame) => {
			let turned = frame / 12 / 8;
			effect.mark(
				ring(radius, 12, "d"),
				ring(radius, 1.8, "b"),
				ring(radius - 11, 1.2, "B"),
				ring(radius - 13.4, 0.8, "g", 1, 24, -turned),
			);
			for (let index = 0; index < 8; index++) {
				let at = around(index / 8 + turned, radius - 6);
				let name = names[index % names.length]!;
				effect.mark(...glyph(name, at, 3.6, 1.5, "B"), ...glyph(name, at, 3.6, 0.8, "w"));
			}
			for (let spark = 0; spark < 18; spark++) {
				let climb = (frame / 12 + scatter(spark, 81)) % 1;
				let [x, y] = around(spark / 18, radius - 1);
				effect.mark(
					limb(
						[
							[x, y - climb * 9],
							[x, y - climb * 9 - 4 * (1 - climb)],
						],
						0.9 * (1 - climb) + 0.3,
						0.3,
						climb < 0.5 ? "i" : "b",
					),
				);
			}
		},
	);
}
