/**
 * The wanderers that stand as people do and are none: a statue of marble that dances with a ribbon of
 * crystal, and a robe of slate with nothing under its hat but a light, which herds with a crook.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing } from "./creature";
import type { Point } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, curve, Figure, flat, limb, pixels, reach, rod } from "./figure";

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

const SHEPHERD: Biped = {
	x: 30,
	feet: 54,
	leg: { length: 0, width: 2, apart: 3, tones: "cc", foot: "cc" },
	torso: { width: 8, height: 11, tones: "abc" },
	arm: { length: 10, width: 2.4, tones: "abc", hand: "sS" },
	neck: 8,
	style: "cast",
	clothes: (figure, [x, y], { sink, step, view }) => {
		let hem = y + 13 - sink;
		for (let [row, key] of (["c", "b", "a"] as const).entries()) {
			let top = y + 4 - row * 6;
			let wide = 12 - row * 2;
			let plates = [-1, -0.34, 0.34, 1].map(
				(side) => x + side * wide * 0.72 + step * (2 - row) * 0.5,
			);
			figure.draw(
				...plates.map((plate) =>
					flat(
						[
							[plate - wide * 0.3, top - 3],
							[plate + wide * 0.3, top - 3],
							[plate + wide * 0.36, top + 5],
							[plate, Math.min(hem, top + 9)],
							[plate - wide * 0.36, top + 5],
						],
						key,
					),
				),
			);
		}
		if (view === "up") return;
		figure.mark(ball(x, y - 8, 3, 2, "F"));
	},
	head: (figure, [x, y], { isHurt, isTired, thrust, view }) => {
		let glow = isHurt ? 2 : 3.6 + Math.abs(thrust);
		if (view !== "up") {
			if (!isHurt && !isTired) figure.mark(ball(x, y + 1, glow + 2.6, glow + 1.8, "G"));
			figure.draw(ball(x, y + 1, glow, glow, isTired ? "G" : "g"));
			figure.mark(ball(x, y + 1, glow * 0.5, glow * 0.5, isTired ? "g" : "h"));
		} else figure.draw(ball(x, y + 1, 4, 4, "F"));
		let tilt = isTired || isHurt ? 3 : 0;
		let brim = y - 5;
		figure.draw(
			flat(
				[
					[x - 14, brim + 1 - tilt],
					[x - 6, brim - 4 - tilt * 0.4],
					[x - 3, brim - 9],
					[x + 4, brim - 10],
					[x + 6, brim - 4 + tilt * 0.4],
					[x + 14, brim + tilt],
					[x + 9, brim + 3 + tilt],
					[x - 9, brim + 3 - tilt],
				],
				"e",
			),
		);
		figure.mark(
			limb(
				[
					[x - 11, brim + 0.5 - tilt * 0.8],
					[x - 4, brim - 3],
				],
				0.9,
				0.9,
				"d",
			),
			limb(
				[
					[x - 8, brim + 2 - tilt * 0.6],
					[x + 9, brim + 2 + tilt * 0.6],
				],
				0.7,
				0.7,
				"f",
			),
			limb(
				[
					[x - 2, brim - 8],
					[x + 1, brim - 5],
				],
				0.7,
				0.7,
				"d",
			),
		);
	},
	held: (figure, hand, angle, { thrust }) => {
		figure.draw(rod(hand, angle, -13, 14, 1.1, "kK"));
		let top = reach(hand, angle, 14);
		let hook = [-10, -60, -120, -190].map((turn) =>
			reach(reach(top, angle + 90, 4), angle + 270 - turn - 180, 4),
		);
		figure.draw(limb([top, ...curve(hook)], 1.2, 0.9, "kK"));
		let hung = reach(reach(top, angle + 90, 7), 180, 4);
		figure.draw(
			flat(
				[
					[hung[0] - 2, hung[1]],
					[hung[0], hung[1] - 4],
					[hung[0] + 2, hung[1]],
					[hung[0], hung[1] + 4],
				],
				thrust === 0 ? "g" : "h",
			),
		);
	},
};

/** The hollow shepherd. */
export const hollowShepherd: CreatureDrawing = {
	width: 60,
	height: 58,
	feet: [30, 54],
	shadow: 1.2,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(60, 58), SHEPHERD, moment),
	palettes: coatsOf({
		a: "#8ca0a8",
		b: "#5c7080",
		c: "#384858",
		d: "#c0a078",
		e: "#806048",
		f: "#4c3430",
		F: "#18202c",
		g: "#80f0d0",
		G: "#308c90",
		h: "#f0fff0",
		k: "#c8b088",
		K: "#705840",
		s: "#6c7884",
		S: "#404858",
	}),
};
