/**
 * The blast of a rune: its sign flies up in light and pieces of the floor go around. One of the animations of
 * the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, puffs, rays, ring, scatter, splinter } from "../effect";

import { RUNE } from "./colors";
import { glyph } from "./glyph";
import { GLYPHS } from "./glyphs";

/** The blast of a rune: its sign flies up in light and pieces of the floor go around. */
export function blast(name: keyof typeof GLYPHS, radius: number, pieces: number): Animation {
	let [width, height] = [Math.ceil(radius * 2 + 10), Math.ceil(radius * 2 + 22)];
	let anchor: Point = [width / 2, height / 2 + 6];
	return animate(
		{ width, height, anchor, frames: 7, rate: 17, loops: false },
		RUNE,
		(effect, frame) => {
			let share = frame / 6;
			let open = Math.sqrt(share);
			effect.mark(
				ball(0, 0, radius * (0.4 + open * 0.55), radius * (0.4 + open * 0.55), "D"),
				ring(radius * (0.35 + open * 0.65), 3.4 * (1.15 - share), share < 0.5 ? "i" : "b"),
			);
			if (frame < 5) {
				effect.mark(
					...rays(pieces, radius * 0.2, radius * (0.55 + open * 0.4), radius * 0.09, "b", 0.3),
				);
			}
			if (frame > 1)
				effect.mark(...puffs(8, radius * open * 0.72, radius * 0.2 * (1.2 - share), "hgG"));
			if (frame < 2) effect.mark(ball(0, 0, radius * 0.44, radius * 0.44, "wib"));
			for (let index = 0; index < pieces; index++) {
				let turn = (index + scatter(index, 71) * 0.7) / pieces;
				let [x, y] = around(turn, radius * open * (0.5 + scatter(index, 72) * 0.42));
				let up = Math.sin(share * Math.PI) * (5 + scatter(index, 73) * 7);
				let long = radius * 0.13 * (1.2 - share * 0.6);
				effect.draw(...splinter([x, y - up], turn + share * 0.4, long, long * 0.6, "s", "K"));
			}
			if (frame < 5) {
				let rises: Point = [0, -4 - share * 12];
				effect.mark(...glyph(name, rises, radius * 0.26, 1.7, "B"));
				effect.mark(...glyph(name, rises, radius * 0.26, 1, "w"));
			}
		},
	);
}
