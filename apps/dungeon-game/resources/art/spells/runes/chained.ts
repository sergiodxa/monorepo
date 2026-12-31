/**
 * Chains of light that come out of the floor around a place and pull at its middle. One of the animations of
 * the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, ring } from "../effect";

import { RUNE } from "./colors";
import { glyph } from "./glyph";

/** Chains of light that come out of the floor around a place and pull at its middle. */
export function chained(radius: number): Animation {
	let [width, height] = [Math.ceil(radius * 2 + 8), Math.ceil(radius * 2 + 20)];
	let anchor: Point = [width / 2, height / 2 + 6];
	return animate(
		{ width, height, anchor, frames: 4, rate: 9, loops: true },
		RUNE,
		(effect, frame) => {
			effect.mark(
				ball(0, 0, radius, radius, "D"),
				ring(radius, 1.6, "b", 1, 12, frame / 48),
				...glyph("need", [0, 0], radius * 0.5, 1.3, "g"),
			);
			for (let chain = 0; chain < 6; chain++) {
				let turn = (chain + 0.5) / 6;
				let [fromX, fromY] = around(turn, radius * 0.92);
				let pull = frame % 2 === chain % 2 ? 0.8 : 0;
				for (let link = 0; link < 7; link++) {
					let share = link / 6;
					let up = Math.sin(share * Math.PI * 0.62) * 13 + pull * Math.sin(share * Math.PI);
					let [x, y] = [fromX * (1 - share * 0.82), fromY * (1 - share * 0.82) - up];
					let isFlat = link % 2 === 0;
					effect.draw(ball(x, y, isFlat ? 2 : 1.3, isFlat ? 1.3 : 2, "ibB"));
				}
				effect.draw(ball(fromX, fromY, 2.4, 1.6, "sSK"));
			}
		},
	);
}
