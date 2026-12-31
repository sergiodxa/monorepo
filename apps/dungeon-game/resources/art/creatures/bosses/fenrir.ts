/**
 * Fenrir, the wolf that the gods tied down. It starts with its chain and its collar, breaks the chain
 * with its first wound, and with the second one its mane turns to ice and its eyes burn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf, HEAVY } from "../creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { drawSweat } from "./minotaur";

/** Locks of fur that stand out of a line, each toward its own point. */
function locks(
	places: ReadonlyArray<readonly [from: Point, to: Point, width: number]>,
	key: string,
): Shape[] {
	return places.map(([[x, y], to, width]) => {
		let turn = Math.atan2(to[1] - y, to[0] - x) + Math.PI / 2;
		let [dx, dy] = [Math.cos(turn) * width, Math.sin(turn) * width];
		return flat([[x - dx, y - dy], to, [x + dx, y + dy]], key);
	});
}

/** The links of a chain along some places. */
function drawChain(figure: Figure, places: ReadonlyArray<Point>): void {
	for (let [x, y] of curve(places).filter((_, index) => index % 2 === 0)) {
		figure.draw(ball(x, y, 2, 1.7, "nm"));
		figure.mark(pixels(["o"], Math.floor(x), Math.floor(y)));
	}
}

/** A long leg with claws. */
function drawLeg(
	figure: Figure,
	[x, y]: Point,
	[footX, footY]: Point,
	knee: number,
	tones: string,
): void {
	figure.draw(
		limb(
			[
				[x, y],
				[(x + footX) / 2 + knee, (y + footY) / 2],
				[footX, footY - 2],
			],
			5,
			2.8,
			tones,
		),
	);
	figure.draw(
		ball(footX + 1.5, footY - 1.5, 4.6, 2.6, tones),
		pixels(["d.d.d"], footX, Math.round(footY - 0.5)),
	);
}

/** Fenrir from the side. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, phase, sink, step, thrust } = moment;
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let fur = phase === 2 ? "i" : "c";
	let back = 38 + sink + crouch * 5 - leap * 5 + (isTired ? 9 : 0);
	let head: Point = [
		74 + leap * 7 - crouch * 7 - (isHurt ? 6 : 0),
		30 + sink + crouch * 11 - leap * 2 + (isTired ? 21 : 0),
	];
	let foot = (x: number, stride: number, isFront: boolean): Point => {
		let lifted = Math.max(0, stride) * 3 + leap * (isFront ? 14 : 5);
		return [x + stride * 6 + leap * (isFront ? 14 : -12), 66 - lifted];
	};
	drawLeg(figure, [30, back + 7], foot(29, -step, false), -3, "cc");
	drawLeg(figure, [62, back + 7], foot(63, step, true), 1, "cc");
	let tail: Point[] = [
		[22, back - 2],
		[11, back - 7 - crouch * 7 + leap * 6],
		[3, back - 19 - crouch * 4 + leap * 16 + (isTired ? 34 : 0)],
	];
	figure.draw(
		...locks(
			[
				[[13, back - 8], [5, back - 6], 4],
				[[9, back - 13], [0, back - 12], 3],
			],
			fur,
		),
		limb(curve(tail), 6, 2.4, "abc"),
	);
	figure.draw(
		...locks(
			[0, 1, 2, 3, 4, 5, 6].map((index) => [
				[30 + index * 6, back - 6],
				[23 + index * 6 - leap * 3, back - 15 - (index > 3 ? 5 : 0) - (phase === 2 ? 5 : 0)],
				4,
			]),
			fur,
		),
		ball(32, back + 2, 13, 10, "abc"),
		ball(45, back, 14, 9, "abc"),
		ball(59, back - 1, 13, 13, "abc"),
		...locks(
			[
				[[58, back + 8], [55, back + 17], 4],
				[[64, back + 7], [62, back + 16], 4],
			],
			"b",
		),
	);
	figure.mark(
		...locks(
			[
				[[30, back], [24, back + 5], 2],
				[[42, back - 2], [36, back + 3], 2],
				[[54, back + 2], [48, back + 7], 2],
			],
			"c",
		),
	);
	if (phase > 0)
		figure.mark(
			limb(
				[
					[34, back - 4],
					[38, back + 3],
				],
				0.8,
				0.8,
				"r",
			),
			limb(
				[
					[38, back - 5],
					[42, back + 2],
				],
				0.8,
				0.8,
				"r",
			),
		);
	drawLeg(figure, [26, back + 8], foot(24, step, false), -3, "abc");
	drawLeg(figure, [57, back + 8], foot(57, -step, true), 1, "abc");
	figure.draw(limb([[62, back - 5], head], 10, 8, "abc"));
	figure.draw(
		limb(
			[
				[65, back - 12 + crouch * 6],
				[70 + leap * 3, back + 4],
			],
			2.6,
			2.6,
			"nmM",
		),
	);
	if (phase === 0)
		drawChain(figure, [
			[69, back + 5],
			[66, back + 16],
			[73, back + 24],
		]);
	else figure.draw(ball(69 + leap * 3, back + 8, 2.2, 1.8, "nm"));
	let [x, y] = head;
	figure.head([x - 7, y + 5], () => {
		let ear = (dx: number, tones: string): void => {
			figure.draw(
				flat(
					[
						[x - 7 + dx, y - 5],
						[x - 9 + dx - crouch * 6, y - 19 + crouch * 6 + (isTired ? 5 : 0)],
						[x + 1 + dx, y - 7],
					],
					tones,
				),
			);
		};
		ear(-2, "c");
		let jaw = choose(0, [leap > 0, 7], [crouch > 0, 3], [isTired, 4]);
		if (jaw > 0) {
			figure.draw(
				limb(
					[
						[x + 2, y + 5],
						[x + 13, y + 5 + jaw],
					],
					3,
					1.8,
					"bc",
				),
			);
			figure.mark(
				flat(
					[
						[x + 4, y + 3],
						[x + 15, y + 4],
						[x + 13, y + 4 + jaw * 0.6],
					],
					"r",
				),
			);
		}
		figure.draw(
			...locks(
				[
					[[x - 6, y + 4], [x - 13, y + 12], 4],
					[[x - 2, y + 6], [x - 7, y + 14], 4],
				],
				fur,
			),
			ball(x, y, 10, 8.6, "abc"),
			limb(
				[
					[x + 5, y + 1],
					[x + 16, y + 2],
				],
				5,
				3.2,
				"abc",
			),
		);
		figure.mark(
			limb(
				[
					[x + 7, y + 4],
					[x + 17, y + 4],
				],
				1.1,
				1,
				"d",
			),
			pixels(["ooo", "ooo", ".o."], x + 17, y - 1),
		);
		if (jaw > 0)
			figure.mark(
				pixels(["w..w..w", "w..w..."], x + 9, y + 5),
				pixels([".w.w"], x + 9, Math.round(y + 3 + jaw)),
			);
		ear(3, "a");
		drawEyes(figure, [x + 3, y - 4], moment, [".ooo", "oxxx", ".xx."], 1);
		if (phase === 2 && !isHurt && !isTired)
			figure.mark(
				limb(
					[
						[x + 3, y - 3],
						[x - 5, y - 6],
					],
					1,
					0.4,
					"x",
				),
			);
		drawSweat(figure, [x - 3, y - 13], moment);
	});
}

/** Fenrir's face from the front, or the back of its head. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isTired, phase, thrust, view } = moment;
	let crouch = Math.max(0, -thrust);
	let fur = phase === 2 ? "i" : "c";
	for (let side of [-1, 1]) {
		figure.draw(
			flat(
				[
					[x + side * 4, y - 6],
					[x + side * (12 + crouch * 5), y - 21 + crouch * 7 + (isTired ? 6 : 0)],
					[x + side * 13, y - 3],
				],
				"a",
			),
		);
		if (view === "down")
			figure.mark(
				flat(
					[
						[x + side * 7, y - 7],
						[x + side * (11.4 + crouch * 4.5), y - 16 + crouch * 6 + (isTired ? 5 : 0)],
						[x + side * 11, y - 4],
					],
					"c",
				),
			);
	}
	let ruff = [-2, -1, 1, 2].map((index): readonly [Point, Point, number] => [
		[x + index * 5, y + 3],
		[x + index * 9.5, y + 14 - Math.abs(index) * 2],
		5,
	]);
	figure.draw(...locks(ruff, fur), ball(x, y, 13.6, 10.4, "abc"));
	if (view === "up") {
		figure.mark(...locks([[[x, y - 7], [x, y + 3], 2]], "c"));
		return;
	}
	let jaw = choose(0, [thrust > 0, 6], [crouch > 0 || isTired, 3]);
	if (jaw > 0) figure.draw(ball(x, y + 8 + jaw * 0.6, 5.4, 4 + jaw * 0.4, "bc"));
	if (jaw > 0) figure.mark(ball(x, y + 8 + jaw * 0.5, 4, 2.6 + jaw * 0.4, "r"));
	figure.draw(ball(x, y + 5, 6.6, 5, "dde"));
	figure.mark(pixels([".oooo.", "oooooo", ".oooo.", "..oo.."], x - 3, y + 1));
	if (jaw > 0) figure.mark(pixels(["w......w", "w......w", ".w....w."], x - 4, y + 9));
	else
		figure.mark(
			limb(
				curve([
					[x - 4, y + 7.5],
					[x, y + 6.4],
					[x + 4, y + 7.5],
				]),
				0.5,
				0.5,
				"o",
			),
		);
	drawEyes(figure, [x, y - 4], moment, ["ooo..", "xxxo.", ".xxxo"], 2.4);
	figure.mark(
		limb(
			[
				[x, y - 9],
				[x, y - 3],
			],
			1,
			0.5,
			"c",
		),
	);
	if (phase > 0)
		figure.mark(
			limb(
				[
					[x + 4, y - 8],
					[x + 10, y + 2],
				],
				0.7,
				0.7,
				"r",
			),
		);
	drawSweat(figure, [x - 15, y - 8], moment);
}

/** Fenrir from the front or from behind. */
function drawEnd(figure: Figure, moment: Moment): void {
	let { isTired, phase, sink, step, thrust, view } = moment;
	let isUp = view === "up";
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let fur = phase === 2 ? "i" : "c";
	let x = 45;
	let low = sink + crouch * 4 + (isTired ? 8 : 0);
	let head: Point = [x, isUp ? 21 + low + crouch * 3 - leap * 4 : 34 + low + crouch * 3 + leap * 7];
	let tail = (): void => {
		let points: Point[] = isUp
			? [
					[x, 40 + low],
					[x + 4 + step * 4, 50 + low - crouch * 12],
					[x + 6 + step * 7, 60 - crouch * 32 - leap * 6],
				]
			: [
					[x + 8, 24],
					[x + 20, 15 + low],
					[x + 22 + step * 3, 3 + low + (isTired ? 14 : 0)],
				];
		let [, middle, end] = points as [Point, Point, Point];
		figure.draw(
			...locks(
				[
					[middle, [middle[0] + 8, middle[1] - 2], 3],
					[middle, [middle[0] - 7, middle[1] + 3], 3],
				],
				fur,
			),
			limb(curve(points), 6, 2.6, "abc"),
		);
		figure.draw(ball(end[0], end[1], 2.6, 3, "d"));
	};
	if (!isUp) tail();
	let drawIt = (): void => drawFace(figure, head, moment);
	if (isUp) figure.head([x, head[1] + 9], drawIt);
	for (let side of [-1, 1]) figure.draw(ball(x + side * 12, 58, 4.6, 8, "cc"));
	let spikes = [-3, -2, -1, 0, 1, 2, 3].map((index): readonly [Point, Point, number] => [
		[x + index * 4.4, 26 + low],
		[x + index * 7, 10 + low + Math.abs(index) * 4 - (phase === 2 ? 5 : 0)],
		4,
	]);
	if (!isUp) figure.draw(...locks(spikes, fur));
	figure.draw(
		...locks(
			[-1, 1].flatMap((side): (readonly [Point, Point, number])[] => [
				[[x + side * 13, 36 + low], [x + side * 23, 40 + low], 4],
				[[x + side * 11, 44 + low], [x + side * 20, 51 + low], 4],
			]),
			fur,
		),
		ball(x, 37 + low - leap * 3, 16, 16, "abc"),
	);
	if (isUp)
		figure.draw(
			...locks(
				[-2, -1, 0, 1, 2].map((index): readonly [Point, Point, number] => [
					[x + index * 5, 25 + low],
					[x + index * 6, 37 + low - Math.abs(index) * 2],
					3.6,
				]),
				fur,
			),
		);
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 4;
		let foot: Point = [
			x + side * (9 + leap * 6 + (isTired ? 4 : 0)) - 1.5,
			66 - lifted + (isUp ? 0 : leap * 3),
		];
		drawLeg(figure, [x + side * 9, 48 + low * 0.6], foot, side, "abc");
	}
	if (isUp) {
		tail();
		return;
	}
	figure.draw(
		limb(
			curve([
				[x - 13, head[1] + 9],
				[x, head[1] + 14],
				[x + 13, head[1] + 9],
			]),
			2.4,
			2.4,
			"nmM",
		),
	);
	if (phase === 0)
		drawChain(figure, [
			[x, head[1] + 17],
			[x - 3, head[1] + 24],
			[x + 5, head[1] + 31],
		]);
	figure.head([x, head[1] + 4], drawIt);
}

/** The boss of the frozen underworld. */
export const fenrir: CreatureDrawing = {
	width: 100,
	height: 76,
	feet: [46, 67],
	shadow: 3,
	rest: "back",
	extras: [...HEAVY, "rush"],
	draw: (moment) => {
		let figure = new Figure(100, 76);
		if (moment.view === "side") drawSide(figure, moment);
		else drawEnd(figure, moment);
		return figure;
	},
	palettes: coatsOf(
		{
			a: "#8c98c0",
			b: "#505c88",
			c: "#2c3458",
			d: "#f0f4ff",
			e: "#a8b4d0",
			f: "#606c98",
			i: "#a0ecff",
			j: "#58b8e8",
			m: "#b08848",
			M: "#6c4828",
			n: "#f0d088",
			r: "#e03850",
			x: "#ffe050",
		},
		{
			strong: { a: "#a08898", b: "#5c4458", c: "#302438", d: "#f0e8e8" },
			rare: { d: "#ffffff" },
			"rare-strong": { d: "#ffffff" },
		},
	),
};
