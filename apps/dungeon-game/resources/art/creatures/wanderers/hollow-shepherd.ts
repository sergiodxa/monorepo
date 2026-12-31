/**
 * The hollow shepherd. Part of those who wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, reach, rod } from "../figure";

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
