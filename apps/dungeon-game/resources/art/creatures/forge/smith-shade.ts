/**
 * The shade of a smith, who still works. Part of the creatures of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, pixels, reach, rod } from "../figure";
import { drawEyes } from "../human";

import { FIRE } from "./fire";

const SHADE: Biped = {
	x: 30,
	feet: 36,
	leg: { length: 0, width: 0, apart: 0, tones: "a", foot: "a" },
	torso: { width: 7, height: 5.6, tones: "abc" },
	arm: { length: 8, width: 2.3, tones: "abc", hand: "abc" },
	neck: 6.6,
	style: "swing",
	back: (figure, [x, y], { frame, step, view }) => {
		let wave = (frame % 2 === 0 ? 1.5 : -1.5) + step;
		let way = view === "side" ? -1 : 1;
		figure.draw(
			limb(
				curve([
					[x, y],
					[x - way * 1, y + 6],
					[x + way * (3 + wave * 0.5), y + 9],
					[x + way * (7 + wave), y + 11],
				]),
				6,
				0.8,
				"abc",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		if (view === "up") {
			figure.mark(
				limb(
					[
						[x - 6, y + 1],
						[x + 6, y + 1],
					],
					0.8,
					0.8,
					"e",
				),
				limb(
					[
						[x - 4, y - 4],
						[x + 4, y - 1],
					],
					0.7,
					0.7,
					"e",
				),
			);
			return;
		}
		let side = view === "side" ? 2 : 0;
		figure.draw(
			flat(
				[
					[x - 4 + side, y - 3],
					[x + 4 + side, y - 3],
					[x + 5 + side * 0.5, y + 8],
					[x - 5 + side, y + 8],
				],
				"e",
			),
		);
		figure.mark(
			limb(
				[
					[x - 3 + side, y - 2],
					[x - 4 + side, y + 7],
				],
				0.6,
				0.6,
				"d",
			),
			pixels(["ff", "ff"], x + side, y + 2),
		);
	},
	head: (figure, [x, y], moment) => {
		let { view } = moment;
		let isSide = view === "side";
		figure.draw(ball(x, y, 6.6, 6, "abc"));
		if (view === "up") {
			figure.mark(
				limb(
					[
						[x - 6, y + 1],
						[x + 6, y + 1],
					],
					1,
					1,
					"e",
				),
			);
			return;
		}
		let front = isSide ? 2 : 0;
		figure.draw(
			ball(x - 3.4 + front * 1.6, y + 4, 3.4, 3, "ghH"),
			ball(x + 3.4 + front * 0.6, y + 4, 3.4, 3, "ghH"),
			limb(
				[
					[x + front, y + 4],
					[x + front, y + 9],
				],
				3.8,
				1.6,
				"ghH",
			),
		);
		figure.mark(
			limb(
				[
					[x - 6, y - 3],
					[x + 6, y - 3],
				],
				0.9,
				0.9,
				"e",
			),
		);
		drawEyes(figure, [x + front, y - 1], moment, ["oo.", "xxo"], 1);
	},
	held: (figure, hand, angle) => {
		figure.draw(rod(hand, angle, -3, 9, 1, "kK"));
		let [x, y] = reach(hand, angle, 10);
		figure.draw(rod([x, y], angle + 90, -3.6, 3.6, 2.8, "nmM"));
		let [ex, ey] = reach([x, y], angle + 90, 4);
		figure.mark(ball(ex, ey, 1.6, 1.8, "r"));
	},
};

/** The shade of a smith, who still works. */
export const smithShade: CreatureDrawing = {
	width: 60,
	height: 54,
	feet: [30, 45],
	shadow: 1,
	lift: 2,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(60, 54), SHADE, moment),
	palettes: coatsOf(
		{
			...FIRE,
			a: "#b8d8d8",
			b: "#6890a8",
			c: "#405878",
			d: "#c08058",
			e: "#784030",
			f: "#e88838",
			g: "#f8f8f0",
			h: "#c8d8d8",
			H: "#8098a8",
			k: "#c08850",
			K: "#704424",
			n: "#d8dce8",
			m: "#8890a8",
			M: "#505870",
			x: "#ff8030",
		},
		{ strong: { h: "#8088a0", g: "#b0b8d0", H: "#505870" } },
	),
};
