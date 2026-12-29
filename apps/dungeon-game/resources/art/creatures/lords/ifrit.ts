/**
 * Ifrit, the lord of fire: a giant of coal from the waist up over a whirl of flames, with horns of black glass, a beard
 * that burns and the gold of a lost palace on its arms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Figure as FigureOf, Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { ball, choose, Figure, flat, limb } from "../figure";
import { drawEyes } from "../human";

import { burst, driftOf, isDown, isRaising, lock } from "./parts";

const FRAME = { width: 144, height: 142 } as const;
const FEET: Point = [72, 130];

/** The flames it stands on, wide at the waist and gathered in a point over the floor. */
function drawWhirl(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { lean, sway } = driftOf(moment);
	let small = moment.isTired ? 0.8 : 1;
	for (let [key, wide, tall] of [
		["r", 17, 1],
		["f", 14, 0.92],
		["e", 9.6, 0.78],
		["d", 5, 0.6],
	] as const) {
		let foot = FEET[1] - 2 - (1 - tall) * 12;
		let shape = [
			lock(
				[
					[x, y + 4],
					[x, y + 18],
					[x + sway, foot - 12],
					[x + sway * 2 + lean, foot],
				],
				wide * 0.7,
				key,
			),
			lock(
				[
					[x - wide * 0.4, y + 6],
					[x - wide * small, y + 22],
					[x - wide * 0.2 + sway, foot - 12],
					[x + sway * 2 + lean, foot],
				],
				wide * 0.62,
				key,
			),
			lock(
				[
					[x + wide * 0.4, y + 6],
					[x + wide * small, y + 20],
					[x + wide * 0.4 - sway, foot - 14],
					[x + sway * 2 + lean, foot],
				],
				wide * 0.62,
				key,
			),
			lock(
				[
					[x - wide * 0.8, y + 14],
					[x - wide * 1.5, y + 22],
					[x - wide * 1.5 - sway, y + 13],
				],
				wide * 0.24,
				key,
			),
			lock(
				[
					[x + wide * 0.6, y + 22],
					[x + wide * 1.4, y + 29],
					[x + wide * 1.5 - sway, y + 20],
				],
				wide * 0.22,
				key,
			),
		];
		if (key === "r") figure.draw(...shape);
		else figure.mark(...shape);
	}
}

/** Its vest and the gold over it, with the fire inside showing between the coals. */
function drawClothes(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let front = isSide ? 4 : 0;
	drawWhirl(figure, [x, y + 5], moment);
	figure.draw(ball(x, y - 1, isSide ? 13 : 16, 13, "abc"));
	if (moment.view !== "up") {
		let hot = moment.phase === 0 ? "e" : "d";
		figure.mark(
			burst(
				[x + front, y + 1],
				{ count: 5, inner: 2.4 + moment.phase, outer: [6 + moment.phase * 1.6, 5], turn: 20 },
				"f",
			),
			ball(x + front, y + 1, 2.6 + moment.phase * 0.7, 2.6 + moment.phase * 0.7, hot),
		);
	}
	for (let side of isSide ? [-1] : [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 15, y - 9],
					[x + side * 6, y - 11],
					[x + side * 8, y + 2],
					[x + side * 6, y + 9],
					[x + side * 14, y + 8],
				],
				"p",
			),
			limb(
				[
					[x + side * 6, y - 10],
					[x + side * 8, y + 2],
					[x + side * 6, y + 8],
				],
				1,
				1,
				"y",
			),
		);
	figure.draw(
		limb(
			[
				[x - (isSide ? 11 : 13), y + 9],
				[x + (isSide ? 11 : 13), y + 9],
			],
			2.8,
			2.8,
			"yY",
		),
	);
	figure.draw(ball(x + front, y + 9.4, 3.8, 3.4, "gG"));
	figure.draw(
		limb(
			[
				[x - (isSide ? 8 : 11), y - 10],
				[x + front, y - 6.4],
				[x + (isSide ? 9 : 11), y - 10],
			],
			2,
			2,
			"yY",
		),
	);
}

/** A horn of black glass that leaves the temple, goes back and comes forward again. */
function drawHorn(figure: FigureOf, [x, y]: Point, side: number): void {
	figure.draw(
		lock(
			[
				[x, y],
				[x + side * 9, y - 6],
				[x + side * 14, y + 1],
				[x + side * 12, y + 9],
				[x + side * 5, y + 9],
			],
			3.8,
			"lkK",
		),
	);
}

/** Its head: hair and beard of fire around a broad face of coal. */
function drawHead(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { frame, isHurt, isTired, phase, thrust, view } = moment;
	let isSide = view === "side";
	let tall = choose(
		12 + phase * 4,
		[isTired, 7],
		[thrust < 0 || isRaising(moment), 17 + phase * 4],
	);
	let sway = frame % 2 === 0 ? 1.4 : -1.4;
	let back = isSide ? -6 : 0;
	for (let [key, share] of [
		["f", 1],
		["e", 0.72],
		["d", 0.44],
	] as const) {
		let flames = [-8, -4, 0, 4, 8].map((across, index) =>
			lock(
				[
					[x + across * (0.6 + share * 0.4), y - 4],
					[x + across + back * 0.5, y - 8 - tall * share * 0.5],
					[
						x + across * 1.1 + back + sway,
						y - 8 - tall * share * (1.1 - Math.abs(index - 2) * 0.2),
					],
				],
				4.4 * share,
				key,
			),
		);
		if (key === "f") figure.draw(...flames);
		else figure.mark(...flames);
	}
	if (isSide) drawHorn(figure, [x + 3, y - 5], 0.7);
	figure.draw(ball(x, y, isSide ? 10 : 11, 9.6, "abc"));
	if (view !== "up") {
		let face = x + (isSide ? 4 : 0);
		let gape = choose(0, [thrust > 0 || isRaising(moment), 3], [isHurt || isTired, 1.6]);
		figure.draw(
			...[-6, 0, 6].map((across) =>
				lock(
					[
						[face + across, y + 5],
						[face + across * 1.1, y + 11],
						[face + across * 0.7 + sway, y + 19 - Math.abs(across) * 0.7],
					],
					4,
					"ef",
				),
			),
		);
		figure.mark(
			lock(
				[
					[face, y + 8],
					[face + sway * 0.6, y + 15],
				],
				2.2,
				"d",
			),
		);
		figure.draw(
			limb(
				[
					[face - 6, y + 3.4],
					[face, y + 2],
					[face + 6, y + 3.4],
				],
				2,
				2,
				"f",
			),
		);
		if (gape > 0)
			figure.mark(
				ball(face, y + 5.4 + gape * 0.4, 4, gape, "K"),
				ball(face, y + 6 + gape * 0.5, 2.4, gape * 0.6, "d"),
			);
		drawEyes(figure, [face + (isSide ? 0.6 : 0), y - 3], moment, ["ooo.", "xxoo", ".xx."], 2);
	}
	for (let side of isSide ? [-1] : [-1, 1]) drawHorn(figure, [x + side * 8, y - 5], side);
	figure.draw(
		limb(
			[
				[x - 8, y - 7],
				[x + 8, y - 7],
			],
			1.8,
			1.8,
			"yY",
		),
		ball(x + (isSide ? 6 : 0), y - 7.6, 2.4, 2.6, "gG"),
	);
}

const LORD: Biped = {
	x: FEET[0],
	feet: 92,
	leg: { length: 0, width: 0, apart: 0, tones: "b", foot: "b" },
	torso: { width: 16, height: 13, tones: "abc" },
	arm: { length: 18, width: 5, tones: "abc", hand: "fe" },
	shoulders: 17,
	neck: 14,
	style: "claw",
	lifts: (moment) => (isRaising(moment) ? { elbow: [12, -2], hand: [14, -18] } : null),
	clothes: drawClothes,
	head: drawHead,
	held: drawCuff,
	other: drawCuff,
};

/** The fire of a hand, over a cuff of gold. */
function drawCuff(
	figure: FigureOf,
	[x, y]: Point,
	_angle: number,
	{ frame, thrust }: Moment,
): void {
	let sway = frame % 2 === 0 ? 1 : -1;
	let tall = thrust === 0 ? 6 : 10;
	figure.draw(ball(x, y, 5.6, 5.4, "ef"));
	figure.mark(
		lock(
			[
				[x - 2, y],
				[x - 3, y - tall * 0.6],
				[x - 2 + sway, y - tall],
			],
			2.4,
			"e",
		),
		lock(
			[
				[x + 2, y],
				[x + 3, y - tall * 0.5],
				[x + 3 + sway, y - tall * 0.8],
			],
			2.2,
			"e",
		),
		ball(x, y, 2.6, 2.6, "d"),
	);
}

/** What stays of it: its horns and its gold over a heap of coals. */
function drawAshes(): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let [x, y] = FEET;
	figure.draw(
		...[-22, -10, 3, 15, 25].map((across, index) =>
			ball(x + across, y - 4 - (index % 2) * 2, 9, 5.4, "abc"),
		),
		ball(x - 4, y - 11, 12, 6, "abc"),
	);
	figure.mark(
		...[-18, -3, 11].map((across) => ball(x + across, y - 5, 3, 1.2, "f")),
		ball(x - 3, y - 5, 1.6, 0.7, "d"),
	);
	drawHorn(figure, [x + 9, y - 13], 1);
	drawHorn(figure, [x - 14, y - 14], -1);
	figure.draw(
		limb(
			[
				[x - 8, y - 17],
				[x + 6, y - 17],
			],
			1.8,
			1.8,
			"yY",
		),
		ball(x - 1, y - 18, 2.4, 2.6, "gG"),
	);
	return figure;
}

/** The lord of fire. */
export const IFRIT: StyleCreature = {
	head: 94,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2,
		rest: null,
		extras: ["drink"],
		draw: (moment) =>
			isDown(moment) ? drawAshes() : drawBiped(new Figure(FRAME.width, FRAME.height), LORD, moment),
		palettes: coatsOf({
			a: "#a84840",
			b: "#6c2838",
			c: "#3c1828",
			d: "#fff4a8",
			e: "#ffb038",
			f: "#f06020",
			g: "#60e8d0",
			G: "#2890a0",
			k: "#4c3c58",
			K: "#241c30",
			l: "#9088a8",
			p: "#5c2c80",
			r: "#c02c28",
			x: "#fff080",
			y: "#ffdc60",
			Y: "#c08028",
		}),
	},
};
