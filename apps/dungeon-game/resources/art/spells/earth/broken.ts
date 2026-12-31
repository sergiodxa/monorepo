/**
 * A stone that breaks: its dust, and pieces that fly as far as they hurt. One of the animations of the magic
 * of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { EARTH, animate, around, puffs, rays, scatter, splinter } from "../effect";

import { stone } from "./stone";

/** A stone that breaks: its dust, and pieces that fly as far as they hurt. */
export function broken(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 14);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		EARTH,
		(effect, frame) => {
			let share = frame / (frames - 1);
			let count = radius > 20 ? 13 : 7;
			if (frame === 0) {
				effect.draw(
					...rays(count, 0, radius * 0.75, radius * 0.14, "e"),
					ball(0, 0, radius * 0.42, radius * 0.42, "wer"),
				);
				return;
			}
			let cloud = radius * 0.3 * (1.1 - share * 0.8);
			effect.mark(...puffs(8, radius * (0.25 + share * 0.45), cloud, share > 0.5 ? "gg" : "hg"));
			for (let index = 0; index < count; index++) {
				let turn = (index + scatter(index, 41) * 0.6) / count;
				let far = radius * (0.3 + Math.sqrt(share) * 0.68) * (0.72 + scatter(index, 42) * 0.28);
				let [x, y] = around(turn, far);
				let up = Math.sin(share * Math.PI) * 5 * scatter(index, 43);
				let long = (radius > 20 ? 5 : 3.4) * (1.1 - share * 0.55);
				if (index % 3 === 0) effect.draw(...stone([x, y - up], long * 0.6, share + index / 5));
				else effect.draw(...splinter([x, y - up], turn, long, long * 0.42, "e", "R"));
			}
		},
	);
}
