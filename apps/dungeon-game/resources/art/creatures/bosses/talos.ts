/**
 * The boss of the forge. Part of the guards of the stairs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { HEAVY, coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, pixels, reach, rod } from "../figure";

import { kneel } from "./kneel";

/** Talos' helmet, with a crest that breaks and eyes of fire. */
function drawHelmet(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { phase, view } = moment;
	let isSide = view === "side";
	let crest: Point[] = isSide
		? [
				[x + 6, y - 11],
				[x - 2, y - 15],
				[x - 11, y - 10],
				[x - 13, y + 1],
			]
		: [
				[x, y - 16],
				[x, y - 8],
			];
	if (phase < 2) {
		figure.draw(
			limb(curve(crest), isSide ? 2.6 : 3, isSide ? 2.2 : 3, "ddf"),
			...(isSide
				? []
				: [
						flat(
							[
								[x - 3, y - 16],
								[x + 3, y - 16],
								[x + 5, y - 7],
								[x - 5, y - 7],
							],
							"e",
						),
					]),
		);
	}
	figure.draw(
		ball(x, y - 1, 9, 9, "abc"),
		flat(
			[
				[x - 8.6, y],
				[x + 8.6, y],
				[x + 7, y + 9],
				[x + 2, y + 8],
				[x - 2, y + 8],
				[x - 7, y + 9],
			],
			"b",
		),
	);
	figure.mark(
		limb(
			[
				[x - 8, y - 3],
				[x + 8, y - 3],
			],
			0.8,
			0.8,
			"a",
		),
		limb(
			[
				[x - 6, y + 7],
				[x - 2, y + 6.4],
			],
			0.6,
			0.6,
			"a",
		),
	);
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x, y - 8],
					[x, y + 6],
				],
				0.9,
				0.9,
				"c",
			),
		);
		return;
	}
	let front = isSide ? 3 : 0;
	figure.mark(
		flat(
			[
				[x - 6 + front * 1.6, y - 1.5],
				[x + 6 + front * 0.4, y - 1.5],
				[x + 5 + front * 0.5, y + 2],
				[x + 1.4 + front, y + 2],
				[x + 1.4 + front, y + 8],
				[x - 1.4 + front, y + 8],
				[x - 1.4 + front, y + 2],
				[x - 5 + front * 1.6, y + 2],
			],
			"o",
		),
	);
	let eye = moment.isHurt || moment.isTired ? ["RRR"] : ["xxx", ".yy"];
	let at = Math.round(y - 1);
	if (isSide) figure.mark(pixels(eye, x + 5, at));
	else
		figure.mark(
			pixels(eye, x - 5, at),
			pixels(
				eye.map((row) => Array.from(row).reverse().join("")),
				x + 2,
				at,
			),
		);
	if (phase > 0)
		figure.mark(
			limb(
				[
					[x - 6, y - 8],
					[x - 3, y - 5],
					[x - 4, y - 3],
				],
				0.6,
				0.6,
				"r",
			),
		);
	if (moment.isTired) {
		/** Steam comes out of it when it overheats. */
		for (let side of [-1, 1])
			figure.mark(
				ball(x + side * 11, y - 6 - moment.frame * 3, 3, 2.4, "w"),
				ball(x + side * 13, y - 11 - moment.frame * 3, 2, 1.8, "w"),
			);
	}
}

/** The body of Talos in a phase of the fight. */
function talosIn(phase: number): Biped {
	return {
		x: 60,
		feet: 80,
		leg: { length: 17, width: 4.6, apart: 6.6, tones: "abc", foot: "bc" },
		torso: { width: 13, height: 12, tones: "abc" },
		arm: { length: 18, width: 4.4, tones: "abc", hand: "abc" },
		shoulders: 14,
		neck: 10,
		style: "swing",
		head: drawHelmet,
		clothes: (figure, [x, y], { thrust, view }) => {
			let side = view === "side" ? 4 : 0;
			figure.draw(
				...[-9, -4.5, 0, 4.5, 9].map((place) =>
					flat(
						[
							[x + place - 2.6, y + 8],
							[x + place + 2.6, y + 8],
							[x + place * 1.1 + 2.4, y + 17],
							[x + place * 1.1 - 2.4, y + 17],
						],
						place % 9 === 0 ? "e" : "f",
					),
				),
			);
			figure.draw(
				limb(
					[
						[x - 10, y + 8],
						[x + 10, y + 8],
					],
					1.8,
					1.8,
					"ab",
				),
			);
			if (view === "up") {
				figure.mark(
					limb(
						[
							[x, y - 8],
							[x, y + 6],
						],
						0.8,
						0.8,
						"c",
					),
					ball(x, y - 2, 3, 3, "c"),
					ball(x, y - 2, 1.8, 1.8, phase > 0 ? "y" : "r"),
				);
				return;
			}
			figure.mark(
				limb(
					[
						[x - 8 + side, y - 1],
						[x - 1 + side, y + 1.4],
					],
					0.7,
					0.7,
					"c",
				),
				limb(
					[
						[x + 1 + side, y + 1.4],
						[x + 8, y - 1],
					],
					0.7,
					0.7,
					"c",
				),
				limb(
					[
						[x + side, y - 6],
						[x + side, y + 6],
					],
					0.7,
					0.7,
					phase > 0 ? "y" : "r",
				),
			);
			if (phase > 0)
				figure.mark(
					limb(
						[
							[x - 8, y - 6],
							[x - 4, y - 3],
							[x - 6, y + 3],
						],
						0.7,
						0.7,
						"r",
					),
					limb(
						[
							[x + 9, y - 3],
							[x + 5, y + 4],
						],
						0.7,
						0.7,
						"r",
					),
				);
			if (phase > 1) {
				let glow = 5.4 + Math.abs(thrust);
				figure.draw(ball(x + side, y - 1, glow, glow, "R"));
				figure.mark(
					ball(x + side, y - 1, glow - 1.2, glow - 1.2, "r"),
					ball(x + side, y - 1, glow - 2.6, glow - 2.6, "y"),
					ball(x + side, y - 1, 1.4, 1.4, "w"),
				);
			}
		},
		held: (figure, hand, angle) => {
			figure.draw(rod(hand, angle, 5, 27, 2.6, "nm"));
			figure.draw(
				flat(
					[
						reach(reach(hand, angle, 26), angle + 90, 3.4),
						reach(hand, angle, 33),
						reach(reach(hand, angle, 26), angle - 90, 3.4),
					],
					"n",
				),
			);
			figure.mark(rod(hand, angle, 6, 24, 0.6, phase > 0 ? "r" : "M"));
			figure.draw(rod(hand, angle, -4, 4, 1.4, "kK"));
			figure.draw(rod(reach(hand, angle, 5), angle + 90, -5, 5, 1.5, "ab"));
		},
		other: (figure, [x, y], _angle, { isBare, view }) => {
			if (isBare) return;
			let wide = view === "side" ? 5 : 9.5;
			figure.draw(ball(x + (view === "side" ? 3 : 2), y - 2, wide, 10, "abc"));
			figure.mark(
				ball(x + (view === "side" ? 3 : 2), y - 2, wide * 0.68, 6.8, "e"),
				ball(x + (view === "side" ? 3 : 2), y - 2, wide * 0.5, 5, "d"),
				ball(x + (view === "side" ? 3 : 2), y - 2, wide * 0.24, 2.4, "b"),
			);
		},
	};
}

const TALOS = [talosIn(0), talosIn(1), talosIn(2)];

/** The boss of the forge. */
export const talos: CreatureDrawing = {
	width: 120,
	height: 92,
	feet: [60, 80],
	shadow: 2.6,
	rest: "side",
	extras: [...HEAVY, "rush"],
	draw: (moment) =>
		drawBiped(new Figure(120, 92), TALOS[Math.min(2, moment.phase)]!, kneel(moment)),
	palettes: coatsOf(
		{
			w: "#fff8d0",
			y: "#ffd048",
			r: "#f07828",
			R: "#a82820",
			a: "#ffe098",
			b: "#c88838",
			c: "#744018",
			d: "#f07060",
			e: "#b02838",
			f: "#701c34",
			k: "#885030",
			K: "#583020",
			m: "#8890b0",
			M: "#505878",
			n: "#d8e0f0",
			x: "#fff080",
		},
		{ rare: { x: "#ffffff" }, "rare-strong": { x: "#ffffff" } },
	),
};
