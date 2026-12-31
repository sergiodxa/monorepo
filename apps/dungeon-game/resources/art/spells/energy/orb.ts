/**
 * An orb that flies to the right, with two sparks around it and a tail that waves. One of the animations of
 * the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, curve, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { ENERGY } from "./colors";

/** An orb that flies to the right, with two sparks around it and a tail that waves. */
export const orb = animate(
	{ width: 44, height: 24, anchor: [31, 12], frames: 6, rate: 16, loops: true },
	ENERGY,
	(effect, frame) => {
		let turn = frame / 6;
		let wave = Math.sin(turn * Math.PI * 2) * 2.4;
		let tail = (lift: number, width: number, long: number, key: string): Shape =>
			limb(
				curve([
					[0, 0],
					[-long * 0.45, wave * lift],
					[-long, -wave * lift],
				]),
				width,
				0.4,
				key,
			);
		effect.mark(
			tail(1, 6, 27, "G"),
			ball(0, 0, 8.6, 8.6, "g"),
			tail(0.8, 3.6, 21, "E"),
			tail(0.6, 1.8, 14, "i"),
		);
		let motes = [0, 0.5].map((offset) => {
			let angle = (turn + offset) * Math.PI * 2;
			return {
				at: [Math.cos(angle) * 8.5, Math.sin(angle) * 5] as Point,
				isFront: angle % (Math.PI * 2) < Math.PI,
			};
		});
		for (let { at, isFront } of motes) if (!isFront) effect.mark(ball(...at, 1.3, 1.3, "C"));
		effect.draw(ball(0, 0, 5.2, 5.2, "ieE"));
		effect.mark(ball(-0.8, -0.8, 2.8, 2.8, "w"));
		for (let { at, isFront } of motes) if (isFront) effect.mark(ball(...at, 1.6, 1.6, "c"));
	},
);
