/**
 * Stones on the floor that jump with the ground, and the cracks that open and close under them. One of the
 * animations of the magic of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { EARTH, animate, around, jagged, patch, ring, scatter } from "../effect";

import { stone } from "./stone";

/** Stones on the floor that jump with the ground, and the cracks that open and close under them. */
export function shaking(radius: number): Animation {
	let [width, height] = [Math.ceil(radius * 2 + 10), Math.ceil(radius * 2 + 24)];
	return animate(
		{ frames: 6, rate: 12, loops: true, width, height, anchor: [width / 2, height / 2 + 5] },
		EARTH,
		(effect, frame) => {
			let turn = frame / 6;
			let jolt = frame % 2 === 0 ? 0.8 : -0.8;
			effect.mark(patch(radius * 0.98, "D", "d"));
			let open = 0.7 + Math.sin(turn * Math.PI * 2) * 0.3;
			let cracks = Array.from({ length: 9 }, (_, index) => {
				let way = (index + scatter(index, 51) * 0.5) / 9;
				let from = around(way, radius * 0.16);
				let to = around(way + 0.03, radius * (0.74 + scatter(index, 52) * 0.2));
				let fork = around(way + 0.045, radius * 0.5);
				let end = around(way + 0.085, radius * (0.7 + scatter(index, 53) * 0.2));
				return [
					limb(jagged(from, to, 5, radius * 0.07, index), 2.2 * open, 0.6, "K"),
					limb(jagged(fork, end, 3, 3, index + 3), 1.2 * open, 0.4, "K"),
				];
			});
			let loose = Array.from({ length: Math.round(radius / 3) }, (_, index) => {
				let [x, y] = around(index * 0.382, radius * (0.2 + Math.sqrt(scatter(index, 54)) * 0.74));
				let beat = (turn + scatter(index, 55)) % 1;
				let up = Math.sin(beat * Math.PI) * (3 + scatter(index, 56) * 7);
				return { x, y, up, size: 1.4 + scatter(index, 57) * 2.6, tilt: scatter(index, 58) };
			});
			effect.mark(
				...cracks.flat(),
				ring(radius * (0.25 + turn * 0.75), 2.2, turn > 0.6 ? "g" : "h", 1, 13, turn * 0.2),
				...loose.map(({ size, x, y }) => ball(x, y + 1, size * 0.9, size * 0.4, "d")),
			);
			effect.draw(
				...loose.flatMap(({ size, tilt, up, x, y }) =>
					size > 2.6
						? stone([x + jolt, y - up], size, tilt)
						: [ball(x + jolt, y - up, size, size * 0.85, "erR")],
				),
			);
		},
	);
}
