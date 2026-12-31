/**
 * The marble dancer. Part of those who wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, pixels, reach } from "../figure";

const DANCER: Biped = {
	x: 30,
	feet: 56,
	leg: { length: 14, width: 1.9, apart: 3, tones: "abc", foot: "de" },
	torso: { width: 6, height: 8, tones: "abc" },
	arm: { length: 11, width: 1.8, tones: "abc", hand: "ab" },
	neck: 8,
	style: "swing",
	clothes: (figure, [x, y], { step, thrust, view }) => {
		let flare = Math.abs(thrust) * 4;
		let sway = step * 1.5;
		figure.draw(
			flat(
				[
					[x - 5, y + 2],
					[x + 5, y + 2],
					[x + 13 + flare + sway, y + 12 - flare * 0.8],
					[x + 7, y + 14],
					[x + sway, y + 12],
					[x - 7, y + 14],
					[x - 13 - flare + sway, y + 12 - flare * 0.8],
				],
				"b",
			),
		);
		for (let fold of [-1, 0, 1]) {
			let end: Point = [x + fold * (8 + flare * 0.5) + sway, y + 12];
			figure.mark(limb([[x + fold * 3, y + 4], end], 0.7, 0.9, fold < 0 ? "a" : "c"));
		}
		figure.mark(
			limb(
				[
					[x - 5, y + 2],
					[x + 5, y + 2],
				],
				1.2,
				1.2,
				"e",
			),
		);
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x + 1, y - 6],
					[x + 3, y - 3],
					[x + 1, y - 1],
				],
				0.5,
				0.5,
				"g",
			),
		);
	},
	head: (figure, [x, y], { isHurt, isTired, view }) => {
		let isSide = view === "side";
		let lean = isSide ? 1 : 0;
		figure.draw(ball(x - lean * 5, y - 5 - (1 - lean) * 2, 3.4, 3.4, "de"));
		figure.draw(ball(x, y, 6, 6.4, "abc"));
		figure.mark(
			flat(
				[
					[x - 6, y - 1],
					[x - 4, y - 6],
					[x + 4, y - 6],
					[x + 6, y - 2],
					[x, y - 4],
				],
				"e",
			),
		);
		if (view === "up") return;
		let row = Math.round(y);
		let shut = isTired ? ["cc"] : ["ccc", ".x."];
		let grid = isHurt ? ["x.x", ".x.", "x.x"] : shut;
		figure.mark(pixels(grid, Math.round(x + 1), row));
		if (!isSide) figure.mark(pixels(grid, Math.round(x - 4), row));
		figure.mark(
			limb(
				[
					[x - 3 + lean * 5, y - 5],
					[x - 1 + lean * 4, y - 2],
				],
				0.5,
				0.5,
				"g",
			),
		);
	},
	held: (figure, hand, angle, { frame, thrust }) => {
		let length = 13 + Math.max(0, thrust) * 3;
		let tip = reach(hand, angle, length);
		let wave = frame % 2 === 0 ? 24 : -24;
		let middle = reach(hand, angle + wave * (1 - Math.abs(thrust)), length * 0.55);
		let ribbon = curve([hand, middle, tip]);
		figure.draw(limb(ribbon, 1.9, 0.7, "hiI"));
	},
	other: (figure, hand, angle) => {
		figure.draw(limb([hand, reach(hand, angle, 6)], 1.5, 0.5, "hiI"));
	},
};

/** The marble dancer. */
export const marbleDancer: CreatureDrawing = {
	width: 60,
	height: 60,
	feet: [30, 56],
	shadow: 1.1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(60, 60), DANCER, moment),
	palettes: coatsOf({
		a: "#fffaf0",
		b: "#d8d0d0",
		c: "#9088a0",
		d: "#f0c868",
		e: "#b88440",
		f: "#704828",
		g: "#685c78",
		h: "#d8fff4",
		i: "#60dcc8",
		I: "#288898",
		x: "#48c8c0",
	}),
};
