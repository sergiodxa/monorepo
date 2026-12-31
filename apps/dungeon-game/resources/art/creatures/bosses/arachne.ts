/**
 * The boss of the buried forest. Part of the guards of the stairs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { HEAVY, coatsOf } from "../creature";
import { Figure, ball, choose, curve, flat, limb, pixels } from "../figure";
import { drawSpiderLegs } from "../forest/spider";
import { drawEyes, drawHead } from "../human";

import { drawSweat } from "./minotaur";

/** Arachne's upper body, by her waist. */
function drawWoman(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, phase, thrust, view } = moment;
	let isSide = view === "side";
	let slump = isTired ? 3 : 0;
	let forward = choose(0, [isSide && isHurt, -2], [isSide, thrust * 2 + slump]);
	let chest: Point = [x + forward * 0.6, y - 7 + slump * 0.6];
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let arm = (side: number, isLower: boolean): void => {
		let from: Point = [chest[0] + (isSide ? 0 : side * 4.6), chest[1] - 3 + (isLower ? 4 : 0)];
		let rest: Point = isSide
			? [from[0] + 6 + side, from[1] + 6]
			: [from[0] + side * 5, from[1] + 7];
		let up: Point = isSide
			? [from[0] + 2 + side * 3, from[1] - 13]
			: [from[0] + side * 8, from[1] - 11];
		let out: Point = isSide
			? [from[0] + 13, from[1] + 1 + side]
			: [from[0] - side * 2.4, from[1] + (view === "up" ? -14 : 11)];
		let mix = (a: number, b: number, share: number): number => a + (b - a) * share;
		let share = Math.max(gather, strike);
		let goal = gather > 0 ? up : out;
		let hand: Point = [
			mix(rest[0], goal[0], share) + (isLower ? side * 3 : 0),
			mix(rest[1], goal[1], share) + (isLower ? 5 : 0),
		];
		let elbow: Point = [
			(from[0] + hand[0]) / 2 + (isSide ? -1.5 : side * 2.4),
			(from[1] + hand[1]) / 2 + 1,
		];
		figure.draw(limb([from, elbow, hand], 1.7, 1.4, "sS"), limb([elbow, hand], 1.8, 1.8, "eef"));
		figure.draw(
			...[-0.7, 0, 0.7].map((turn) =>
				limb(
					[
						hand,
						[
							hand[0] + (isSide ? 3 : side * 1.4 + turn * 2),
							hand[1] + (gather > 0 ? -3.4 : 3.2) + (isSide ? turn * 2 : 0),
						],
					],
					0.8,
					0.4,
					"d",
				),
			),
		);
		if (gather > 0)
			figure.mark(ball(hand[0], hand[1] - 5, 1 + gather * 2.2, 1 + gather * 2.2, "w"));
	};
	let arms = (isBefore: boolean): void => {
		if (isSide !== isBefore && isSide) {
			arm(-1, false);
			return;
		}
		for (let side of isSide ? [1] : [-1, 1]) {
			if (phase > 0) arm(side, true);
			arm(side, false);
		}
	};
	if (view === "up" && strike > 0) arms(true);
	if (isSide) arms(false);
	figure.draw(
		limb(
			[
				[x, y + 1],
				[chest[0], chest[1] + 3],
			],
			4.4,
			3.8,
			"eef",
		),
		ball(chest[0], chest[1], 5.4, 5, "eef"),
	);
	if (view !== "up") {
		figure.mark(
			flat(
				[
					[chest[0] - 3 + (isSide ? 2 : 0), chest[1] - 5],
					[chest[0] + 3 + (isSide ? 1 : 0), chest[1] - 5],
					[chest[0] + (isSide ? 2 : 0), chest[1]],
				],
				"s",
			),
			pixels(["yy"], chest[0] - 1 + (isSide ? 2 : 0), chest[1] + 3),
		);
	}
	let head: Point = [x + forward + (isSide ? 1 : 0), chest[1] - 11.4 + slump];
	if (!isSide && !(view === "up" && strike > 0)) arms(true);
	figure.head([head[0], head[1] + 7], () => {
		if (view === "down") figure.draw(ball(head[0], head[1] + 2, 9, 9.4, "hhH"));
		drawHead(figure, head, moment, "long");
	});
	if (isSide) arms(true);
	figure.head([head[0], head[1] + 7], () => {
		figure.draw(
			...[-2, -1, 0, 1, 2].map((index) =>
				limb(
					[
						[head[0] + index * 2.6, head[1] - 5],
						[head[0] + index * 4, head[1] - 11 + Math.abs(index) * 1.6],
					],
					1,
					0.4,
					"yK",
				),
			),
			limb(
				[
					[head[0] - 6, head[1] - 4.6],
					[head[0] + 6, head[1] - 4.6],
				],
				1,
				1,
				"yK",
			),
		);
		if (view !== "up") {
			let eyes =
				isHurt || isTired
					? []
					: [pixels(["x"], head[0] - 3, head[1] - 1), pixels(["x"], head[0] + 2, head[1] - 1)];
			figure.mark(...(isSide ? eyes.slice(1) : eyes));
		}
		drawSweat(figure, [head[0] - 9, head[1]], moment);
	});
}

/** The marks of Arachne's abdomen: an hourglass that turns into eyes. */
function drawAbdomen(figure: Figure, [x, y]: Point, width: number, moment: Moment): void {
	let { isHurt, isTired, phase } = moment;
	figure.draw(ball(x, y, width, width * 0.86, "abc"));
	let shine = ball(x - width * 0.4, y - width * 0.44, width * 0.24, width * 0.13, "a");
	figure.mark(
		shine,
		limb(
			curve([
				[x - width * 0.8, y + 4],
				[x, y + width * 0.55],
				[x + width * 0.8, y + 2],
			]),
			0.7,
			0.7,
			"c",
		),
	);
	figure.mark(
		flat(
			[
				[x - 5, y - 8],
				[x + 5, y - 8],
				[x, y - 1],
			],
			"r",
		),
		flat(
			[
				[x, y - 2],
				[x + 6, y + 6],
				[x - 6, y + 6],
			],
			"r",
		),
	);
	if (phase === 0) return;
	let places: Point[] = [
		[x - 9, y - 1],
		[x + 9, y - 2],
		[x - 5, y + 8],
		[x + 6, y + 8],
		[x, y - 1],
	];
	for (let [ex, ey] of phase === 1 ? places.slice(0, 2) : places) {
		if (isHurt || isTired)
			figure.mark(
				limb(
					[
						[ex - 2.6, ey],
						[ex + 2.6, ey],
					],
					0.8,
					0.8,
					"o",
				),
			);
		else {
			figure.draw(ball(ex, ey, 3, 2.4, "x"));
			figure.mark(pixels(["o", "o", "o"], Math.floor(ex), Math.round(ey - 1.5)));
		}
	}
}

/** Draws Arachne in a moment. */
function drawArachne(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(104, 84);
	let low = sink + (isTired ? 5 : 0);
	let lunge = Math.max(0, thrust) * 4;
	let legs = { feet: 74, reach: 38, knee: 16 - (isTired ? 4 : 0), width: 2.4, tones: "abc" };
	let x = 52;
	if (view === "side") {
		let middle = x - 2 + lunge - (isHurt ? 3 : 0);
		drawSpiderLegs(
			figure,
			{ ...legs, at: [middle + 4, 54 + low], width: 2, tones: "bc" },
			moment,
			-1,
		);
		drawAbdomen(figure, [middle - 17, 45 + low], 19, moment);
		figure.draw(ball(middle + 8, 54 + low, 11, 8.6, "abc"));
		drawSpiderLegs(figure, { ...legs, at: [middle + 4, 56 + low] }, moment, 1);
		drawWoman(figure, [middle + 13, 47 + low], moment);
		return figure;
	}
	let isUp = view === "up";
	for (let side of [-1, 1]) drawSpiderLegs(figure, { ...legs, at: [x, 52 + low] }, moment, side);
	let waist: Point = [x, (isUp ? 40 : 46) + low + (isUp ? -lunge * 0.5 : lunge)];
	if (isUp) {
		drawWoman(figure, waist, moment);
		drawAbdomen(figure, [x + step * 0.5, 55 + low], 18, moment);
		return figure;
	}
	drawAbdomen(figure, [x, 36 + low], 18, moment);
	let face = waist[1] + 10;
	for (let side of [-1, 1])
		figure.draw(
			limb(
				curve([
					[x + side * 7, face + 5],
					[x + side * 9, face + 10],
					[x + side * 5, face + 14],
				]),
				2,
				0.7,
				"dd",
			),
		);
	figure.draw(ball(x, face, 13, 9, "abc"));
	drawEyes(figure, [x, face + 1], moment, ["x..x", ".xx.", ".xx."], 2);
	drawWoman(figure, waist, moment);
	return figure;
}

/** The boss of the buried forest. */
export const arachne: CreatureDrawing = {
	width: 104,
	height: 84,
	feet: [52, 74],
	shadow: 3.4,
	rest: "back",
	extras: [...HEAVY, "rush"],
	draw: drawArachne,
	palettes: coatsOf(
		{
			a: "#8c70b8",
			b: "#503878",
			c: "#2c2048",
			d: "#f8f0e0",
			e: "#a02848",
			f: "#601830",
			h: "#383048",
			l: "#706088",
			H: "#201828",
			i: "#e0fbff",
			j: "#78c8e8",
			K: "#a86828",
			r: "#f04848",
			s: "#f0e0e8",
			S: "#b890b0",
			x: "#ffe050",
			y: "#ffe080",
		},
		{
			strong: { d: "#e8ecf8" },
			rare: { d: "#ffffff", r: "#e86898" },
			"rare-strong": { d: "#ffffff", r: "#e858a0" },
		},
	),
};
