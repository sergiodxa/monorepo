/**
 * The imp of the forge. Part of the creatures of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, choose, curve, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { drawFlame } from "./draw-flame";
import { FIRE } from "./fire";

const IMP: Biped = {
	x: 22,
	feet: 34,
	leg: { length: 5, width: 1.5, apart: 2.4, tones: "bc", foot: "eF" },
	torso: { width: 4.6, height: 4.2, tones: "abc" },
	arm: { length: 6.4, width: 1.3, tones: "abc", hand: "ab" },
	neck: 5.4,
	style: "claw",
	back: (figure, [x, y], { frame, isHurt, step, view }) => {
		let lift = choose(2, [isHurt, 5], [frame % 2 === 0, 0]);
		let isSide = view === "side";
		let way = isSide ? -1 : 1;
		figure.draw(
			limb(
				curve([
					[x, y + 3],
					[x + way * 6, y + 5],
					[x + way * 9, y + 1 + step],
					[x + way * 10, y - 1 + step],
				]),
				0.8,
				0.8,
				"b",
			),
		);
		figure.draw(
			flat(
				[
					[x + way * 8, y - 1 + step],
					[x + way * 10, y - 5 + step],
					[x + way * 12.5, y - 1 + step],
				],
				"e",
			),
		);
		for (let side of isSide ? [-1] : [-1, 1]) {
			figure.draw(
				flat(
					[
						[x + side * 2, y - 2],
						[x + side * 8, y - 9 + lift],
						[x + side * 13, y - 7 + lift],
						[x + side * 12, y - 1 + lift],
						[x + side * 9.5, y - 2 + lift],
						[x + side * 8, y + 2 + lift * 0.5],
						[x + side * 5.5, y - 0.5],
					],
					"e",
				),
			);
			figure.mark(
				limb(
					[
						[x + side * 3, y - 2],
						[x + side * 8, y - 8 + lift],
						[x + side * 12, y - 6 + lift],
					],
					0.6,
					0.6,
					"f",
				),
			);
		}
	},
	head: (figure, [x, y], moment) => {
		let { isHurt, thrust, view } = moment;
		let isSide = view === "side";
		for (let side of [-1, 1]) {
			let at = isSide ? x - 1 + side * 2 : x + side * 4.5;
			let out = isSide ? -3 : side * 4;
			figure.draw(
				limb(
					curve([
						[at, y - 3],
						[at + out, y - 6],
						[at + out * 0.8, y - 10],
					]),
					1.5,
					0.5,
					"dF",
				),
			);
		}
		if (!isSide) {
			for (let side of [-1, 1])
				figure.draw(
					flat(
						[
							[x + side * 5, y - 2],
							[x + side * 11, y - 3],
							[x + side * 5, y + 3],
						],
						"b",
					),
				);
		}
		figure.draw(ball(x, y, 6.8, 5.8, "abc"));
		if (isSide)
			figure.draw(
				flat(
					[
						[x - 1, y - 2],
						[x - 8, y - 4],
						[x - 1, y + 3],
					],
					"a",
				),
			);
		if (view === "up") return;
		drawEyes(figure, [x + (isSide ? 2 : 0), y - 2], moment, ["oo.", "xxo", "xx."], 1);
		let mouth = thrust === 0 && !isHurt ? ["o.....", "wowowo"] : ["oooooo", "wowowo", ".oooo."];
		figure.mark(
			pixels(
				isSide ? mouth.map((row) => row.slice(0, 4)) : mouth,
				x - (isSide ? -2 : 3),
				Math.round(y + 2),
			),
		);
	},
	held: (figure, [x, y], _angle, { frame, thrust, view }) => {
		if (thrust === 0 || (view === "up" && thrust > 0)) return;
		let size = thrust < 0 ? 1.6 - thrust * 1.6 : 2;
		drawFlame(figure, [x, y - (thrust < 0 ? 2 : -1)], size, frame % 2 === 0 ? 1 : -1);
	},
};

/** The imp of the forge. */
export const imp: CreatureDrawing = {
	width: 44,
	height: 40,
	feet: [22, 34],
	shadow: 0.8,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(44, 40), IMP, moment),
	palettes: coatsOf({
		...FIRE,
		a: "#ff9060",
		b: "#d84030",
		c: "#881c30",
		d: "#fff0c8",
		e: "#6c2c58",
		f: "#a05088",
		F: "#a89878",
		x: "#fff070",
	}),
};
