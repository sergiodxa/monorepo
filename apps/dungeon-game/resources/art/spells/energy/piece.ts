/**
 * A piece of a beam to the right from its left end: a heart that beats and two threads that cross around it.
 * One of the animations of the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { flat, limb } from "../../creatures/figure";
import { animate, scatter } from "../effect";

import { ENERGY } from "./colors";

/** The length of a piece of the beam, in units: it repeats after it. */
export const BEAM_PIECE = 24;

/** A piece of a beam to the right from its left end: a heart that beats and two threads that cross around it. */
export function piece(width: number): Animation {
	let height = Math.ceil(width * 2 + 8);
	return animate(
		{ width: BEAM_PIECE + 1, height, anchor: [0.5, height / 2], frames: 6, rate: 24, loops: true },
		ENERGY,
		(effect, frame) => {
			let turn = frame / 6;
			let beat = 1 + Math.sin(turn * Math.PI * 2) * 0.08;
			let line = (half: number, key: string): Shape =>
				flat(
					[
						[-2, -half],
						[BEAM_PIECE + 2, -half],
						[BEAM_PIECE + 2, half],
						[-2, half],
					],
					key,
				);
			let threads = [0, 0.5].map((offset) =>
				Array.from({ length: 15 }, (_, index): Point => {
					let x = (index - 1) * 2;
					let angle = (x / BEAM_PIECE - turn + offset) * Math.PI * 2;
					return [x, Math.sin(angle) * width * 0.82];
				}),
			);
			effect.mark(
				line(width * 1.12, "D"),
				line(width * 0.9 * beat, "d"),
				line(width * 0.66 * beat, "g"),
			);
			effect.mark(limb(threads[1]!, width * 0.07 + 0.35, width * 0.07 + 0.35, "V"));
			effect.mark(
				line(width * 0.46 * beat, "E"),
				line(width * 0.36 * beat, "e"),
				line(width * 0.24 * beat, "w"),
			);
			effect.mark(limb(threads[0]!, width * 0.07 + 0.45, width * 0.07 + 0.45, "c"));
			for (let index = 0; index < 2; index++) {
				let x = ((index / 2 + turn) % 1) * BEAM_PIECE;
				let y = (scatter(index, 31) - 0.5) * width * 0.4;
				effect.mark(
					limb(
						[
							[x - 3, y],
							[x + 3, y],
						],
						0.7,
						0.4,
						"i",
					),
				);
			}
		},
	);
}
