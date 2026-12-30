/**
 * The bosses that crawl and swim. Arachne is a woman over a spider's body, whose abdomen opens its eyes
 * as she is wounded; the Hydra grows a head for each one it loses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf, HEAVY } from "../creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../figure";
import { drawSpiderLegs } from "../forest";
import { drawEyes, drawHead } from "../human";

import { drawSweat } from "./giants";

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

/** The places of the Hydra's heads around its body, from the ones behind to the ones before. */
const NECKS: ReadonlyArray<ReadonlyArray<Point>> = [
	[
		[0, -44],
		[-23, -31],
		[23, -31],
	],
	[
		[-10, -46],
		[14, -45],
		[-27, -29],
		[27, -28],
	],
	[
		[0, -50],
		[-20, -43],
		[20, -42],
		[-31, -25],
		[31, -24],
	],
];

/** One head of the Hydra at the end of its neck. */
function drawSerpent(
	figure: Figure,
	[x, y]: Point,
	moment: Moment,
	way: number,
	index: number,
): void {
	let { isHurt, isTired, phase, thrust, view } = moment;
	let isOpen = thrust !== 0;
	if (view === "up") {
		for (let side of [-1, 1])
			figure.draw(
				flat(
					[
						[x + side * 3, y - 4],
						[x + side * 10, y - 7],
						[x + side * 8, y + 3],
						[x + side * 3, y + 4],
					],
					"e",
				),
			);
		figure.draw(ball(x, y, 6.4, 6, "abc"));
		figure.mark(
			limb(
				[
					[x, y - 5],
					[x, y + 5],
				],
				0.8,
				0.8,
				"e",
			),
		);
		return;
	}
	if (view === "side" || way !== 0) {
		let to = way === 0 ? 1 : way;
		let turned =
			(shape: Shape): Shape =>
			(column, row) =>
				shape(x + (column - x) * to, row);
		figure.draw(
			turned(
				flat(
					[
						[x - 1, y - 4],
						[x - 9, y - 9],
						[x - 8, y - 3],
						[x - 10, y + 2],
						[x - 2, y + 3],
					],
					"e",
				),
			),
		);
		if (isOpen)
			figure.draw(
				turned(
					limb(
						[
							[x + 1, y + 3],
							[x + 8, y + 7],
						],
						2.2,
						1.2,
						"de",
					),
				),
			);
		figure.draw(
			turned(ball(x, y, 6.6, 5.6, "abc")),
			turned(
				limb(
					[
						[x + 3, y + 0.5],
						[x + 10, y + 1],
					],
					3.6,
					2.6,
					"abc",
				),
			),
		);
		if (isOpen) {
			figure.mark(
				turned(pixels(["w..w.w"], x + 5, y + 4)),
				turned(
					limb(
						[
							[x + 4, y + 5],
							[x + 12, y + 5.4 + (index % 2)],
						],
						0.7,
						0.5,
						"r",
					),
				),
			);
		} else
			figure.mark(
				turned(
					limb(
						[
							[x + 5, y + 2.6],
							[x + 12, y + 2.6],
						],
						0.5,
						0.5,
						"o",
					),
				),
			);
		figure.mark(turned(pixels(["o"], x + 11, y - 1)));
		let eye = choose(
			["ooo", "oxx", ".xx"],
			[isHurt, ["o.o", ".o.", "o.o"]],
			[isTired, ["ooo"]],
			[phase > 1, ["ooo", "xxx", "wxx"]],
		);
		figure.mark(turned(pixels(eye, x, y - 3)));
		return;
	}
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 3, y - 5],
					[x + side * 11, y - 8],
					[x + side * 9, y - 1],
					[x + side * 10, y + 4],
					[x + side * 3, y + 4],
				],
				"e",
			),
		);
	figure.draw(ball(x, y, 6.6, 6, "abc"), ball(x, y + 4, 5, isOpen ? 5 : 3.8, "abc"));
	if (isOpen)
		figure.mark(
			ball(x, y + 5.4, 3.8, 2.8, "o"),
			pixels(["w....w", "w....w"], x - 3, y + 4),
			limb(
				[
					[x, y + 6],
					[x, y + 10],
				],
				0.8,
				0.5,
				"r",
			),
		);
	else
		figure.mark(
			limb(
				[
					[x - 4, y + 5.5],
					[x + 4, y + 5.5],
				],
				0.5,
				0.5,
				"o",
			),
			pixels(["o..o"], x - 2, y + 3),
		);
	drawEyes(figure, [x, y - 3], moment, ["ooo", "xxo", ".xx"], 1.4);
}

/** Draws the Hydra in a moment. */
function drawHydra(moment: Moment): Figure {
	let { frame, isHurt, isTired, phase, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(108, 96);
	let [x, y]: Point = [54, 84];
	let isDown = pose === "fall" && frame === 1;
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let isSide = view === "side";
	let pool = (width: number, key: string): Shape => ball(x, y, width, width * 0.26, key);
	figure.mark(
		pool(43 + (frame % 2), "V"),
		pool(39, "v"),
		pool(36 - (frame % 2), "V"),
		pool(30, "u"),
		pool(28, "V"),
	);
	let necks = NECKS[Math.min(2, phase)]!;
	let tail: Point = isSide ? [x - 34, y - 14 + step * 2] : [x + 38, y - 12 + step * 2];
	figure.draw(
		limb(curve([[x, y - 3], [(x + tail[0]) / 2, y - 4], [tail[0], y - 2], tail]), 6, 1.2, "abc"),
	);
	let body = (): void => {
		figure.draw(ball(x, y - 9 + sink * 0.5, isSide ? 23 : 21, 13, "abc"));
		if (view === "up") {
			figure.draw(
				...[-12, -4, 4].map((place) =>
					flat(
						[
							[x - 4, y - 8 + place],
							[x, y - 17 + place],
							[x + 4, y - 8 + place],
						],
						"e",
					),
				),
			);
		} else {
			let side = isSide ? 9 : 0;
			figure.mark(
				ball(x + side, y - 5, 11, 10, "d"),
				...[-6, -2, 2].map((row) =>
					limb(
						[
							[x + side - 9, y - 4 + row],
							[x + side + 9, y - 4 + row],
						],
						0.5,
						0.5,
						"g",
					),
				),
			);
		}
	};
	if (view !== "up") body();
	for (let [index, [dx, dy]] of necks.entries()) {
		let sway = Math.sin(index * 2.3 + frame * 1.5) * 2 + step;
		let turn = pose === "attack" && index % 2 !== frame % 2 ? 0.35 : 1;
		/** From the side the necks stand in a row, the ones behind over the ones before. */
		let share = index / (necks.length - 1);
		let head: Point = isSide
			? [
					x - 8 + share * 36 + sway - gather * 9 + strike * turn * 16,
					y - 52 + share * 28 + sink - gather * 5 + strike * turn * 14,
				]
			: [
					x + dx + sway - gather * dx * 0.1,
					y + dy + sink - gather * 6 + strike * turn * (view === "up" ? -7 : 25),
				];
		if (isTired)
			head = [
				x + dx * 1.15 + (isSide ? 9 : 0),
				y - 9 + Math.abs(dx) * 0.1 - (dy < -40 ? 13 : 0) + frame,
			];
		if (isHurt) head = [head[0] - (isSide ? 6 : 0), head[1] - 3];
		if (isDown) head = [x + dx * 1.1, y - 3 - (dy < -40 ? 6 : 0)];
		let root: Point = isSide ? [x - 10 + share * 24, y - 13] : [x + dx * 0.35, y - 13];
		let bend: Point =
			isTired || isDown
				? [(root[0] + head[0]) / 2, Math.min(root[1], head[1]) - 9]
				: [isSide ? root[0] - 7 - gather * 4 : root[0] + dx * 0.55, (root[1] + head[1]) / 2 + 3];
		figure.draw(limb(curve([root, bend, head]), 5.4, 4.2, "abc"));
		if (view !== "up" && !isTired && !isDown) {
			figure.mark(
				limb(
					curve([root, bend, head])
						.slice(0, 7)
						.map(([px, py]): Point => [px + (isSide ? 2.6 : Math.sign(dx) * -1.6), py + 0.6]),
					1.6,
					1.2,
					"d",
				),
			);
		}
		let way = choose(Math.sign(dx), [isSide, 1], [view === "up" || Math.abs(dx) < 16, 0]);
		let state = isDown ? { ...moment, isHurt: true } : moment;
		figure.head(head, () => drawSerpent(figure, head, state, way, index));
	}
	if (view === "up") body();
	figure.mark(
		limb(
			curve([
				[x - 22, y + 1],
				[x - 10, y + 4],
				[x + 4, y + 4],
				[x + 22, y + 1],
			]),
			1.6,
			1.6,
			"v",
		),
		limb(
			curve([
				[x - 22, y - 0.5],
				[x - 10, y + 2.4],
				[x + 4, y + 2.4],
				[x + 22, y - 0.5],
			]),
			0.7,
			0.7,
			"u",
		),
	);
	return figure;
}

/** The boss of the flooded ruins. */
export const hydra: CreatureDrawing = {
	width: 108,
	height: 96,
	feet: [54, 86],
	shadow: 0,
	rest: null,
	draw: drawHydra,
	palettes: coatsOf({
		u: "#e0fbff",
		v: "#78c8e8",
		V: "#3878b0",
		a: "#88d068",
		b: "#388858",
		c: "#1c4c48",
		d: "#f0e8a0",
		e: "#d85888",
		f: "#883060",
		g: "#b8a860",
		r: "#f04058",
		x: "#ffe048",
	}),
};
