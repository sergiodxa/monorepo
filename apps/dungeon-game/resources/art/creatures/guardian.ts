/**
 * The guardian of a cleared floor: a giant put together from the stone of its stratum, held by the crystal
 * that grows through it. Nothing in it is flesh, and each stratum gives it its own colors and burden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape, Tones } from "./figure";

import { drawBiped } from "./biped";
import { ball, Figure, flat, limb, pixels, reach } from "./figure";

/** The keys of a stratum: its stone, its crystal and what the place has put on it. */
interface Matter {
	stone: Tones;
	crystal: Tones;
	trim: Tones;
}

/** What it is made of in the caves, the forest, the ruins, the forge and the frozen halls. */
const MATTERS: ReadonlyArray<Matter> = [
	{ stone: "abc", crystal: "123", trim: "GH" },
	{ stone: "def", crystal: "456", trim: "IJ" },
	{ stone: "ghk", crystal: "789", trim: "KL" },
	{ stone: "lmn", crystal: "ABC", trim: "MN" },
	{ stone: "pqr", crystal: "DEF", trim: "PQ" },
];

/** A crystal from its foot to its point, with a lit side and a dark one. */
function shard(foot: Point, angle: number, length: number, width: number, tones: Tones): Shape[] {
	let [left, right] = [reach(foot, angle - 90, width), reach(foot, angle + 90, width)];
	let [wideLeft, wideRight] = [reach(left, angle, length * 0.6), reach(right, angle, length * 0.6)];
	let tip = reach(foot, angle, length);
	return [
		flat([left, wideLeft, tip, wideRight, right], tones[1]!),
		flat([foot, reach(foot, angle, length * 0.6), tip, wideRight, right], tones[2]!),
		limb([reach(left, angle, 1.5), wideLeft], 0.6, 0.6, tones[0]!),
	];
}

/** A block of stone: a square one with its corners broken, lit from above. */
function block([x, y]: Point, width: number, height: number, tones: Tones): Shape[] {
	return [
		flat(
			[
				[x - width, y - height * 0.5],
				[x - width * 0.6, y - height],
				[x + width * 0.7, y - height],
				[x + width, y - height * 0.4],
				[x + width * 0.9, y + height * 0.7],
				[x + width * 0.4, y + height],
				[x - width * 0.7, y + height],
				[x - width, y + height * 0.5],
			],
			tones[1]!,
		),
		flat(
			[
				[x - width * 0.9, y - height * 0.45],
				[x - width * 0.55, y - height * 0.95],
				[x + width * 0.65, y - height * 0.95],
				[x + width * 0.3, y - height * 0.45],
			],
			tones[0]!,
		),
		flat(
			[
				[x + width * 0.95, y - height * 0.2],
				[x + width * 0.85, y + height * 0.7],
				[x + width * 0.4, y + height * 0.95],
				[x - width * 0.6, y + height * 0.95],
				[x + width * 0.4, y + height * 0.45],
			],
			tones[2]!,
		),
	];
}

/** What each stratum has left on a shoulder, by its side. */
const BURDENS: ReadonlyArray<(figure: Figure, at: Point, side: number, matter: Matter) => void> = [
	(figure, [x, y], side, { stone }) => {
		figure.draw(...shard([x, y - 2], side * 14, 13, 3, stone));
		figure.draw(...shard([x + side * 4, y - 1], side * 38, 9, 2.4, stone));
	},
	(figure, [x, y], side, { trim }) => {
		figure.draw(ball(x, y - 4, 7, 3.6, trim), ball(x + side * 4, y - 2, 4.4, 3.4, trim));
		for (let at of [-4, 0, 4])
			figure.draw(
				limb(
					[
						[x + at, y - 1],
						[x + at + side, y + 6 + Math.abs(at)],
					],
					0.9,
					0.5,
					trim[1]!,
				),
			);
	},
	(figure, [x, y], _side, { stone, trim }) => {
		figure.draw(...block([x, y - 5], 6.6, 3.4, stone), ...block([x, y - 11], 5, 3, stone));
		figure.mark(
			pixels(
				["K.K.K", "K.K.K", "K.K.K"].map((row) => row.replaceAll("K", stone[2]!)),
				x - 2,
				y - 13,
			),
			limb(
				[
					[x - 6, y - 2],
					[x + 5, y - 2],
				],
				0.9,
				0.9,
				trim[0]!,
			),
		);
	},
	(figure, [x, y], side, { crystal }) => {
		for (let [at, size] of [
			[-3, 9],
			[2, 14],
			[6, 8],
		] as const) {
			let foot: Point = [x + at * side, y - 2];
			figure.draw(limb([foot, reach(foot, side * 8, size)], 3, 0.6, crystal[2]!));
			figure.mark(limb([foot, reach(foot, side * 6, size * 0.6)], 1.7, 0.5, crystal[1]!));
			figure.mark(ball(foot[0], foot[1] - 1, 1, 1.4, crystal[0]!));
		}
	},
	(figure, [x, y], side, { crystal, trim }) => {
		figure.draw(ball(x, y - 3, 7.6, 3.4, trim));
		for (let at of [-3, 1, 5])
			figure.draw(...shard([x + at * side, y], 180, 8 + (at === 1 ? 4 : 0), 1.6, crystal));
	},
];

/** The head: a low block between the shoulders, with a slit of light and a crown of crystal. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment, matter: Matter): void {
	let { isHurt, isTired, view } = moment;
	let { crystal, stone } = matter;
	let low = isTired ? 3 : 0;
	let front = view === "side" ? 3 : 0;
	for (let [at, angle, length] of [
		[-5, -28, 9],
		[5, 28, 9],
		[0, 0, 14],
	] as const)
		figure.draw(...shard([x + at, y - 4 + low], angle, length, at === 0 ? 3 : 2.4, crystal));
	figure.draw(...block([x + front * 0.6, y + low], 9, 7, stone));
	if (view === "up") return;
	figure.mark(
		flat(
			[
				[x - 7 + front * 2, y - 2 + low],
				[x + 7 + front * 0.6, y - 2 + low],
				[x + 6 + front, y + 3 + low],
				[x - 6 + front * 2, y + 3 + low],
			],
			"o",
		),
	);
	if (isHurt) {
		figure.mark(
			limb(
				[
					[x - 4 + front, y + 1],
					[x + 5 + front, y + 1],
				],
				0.6,
				0.6,
				crystal[2]!,
			),
		);
		return;
	}
	let light = isTired ? crystal[2]! : crystal[0]!;
	let eye = isTired ? [light.repeat(3)] : [light.repeat(3), `${light}${light}.`];
	let top = Math.round(y - 1 + low);
	figure.mark(pixels(eye, x + 2 + front, top));
	if (view === "down") figure.mark(pixels(eye, x - 5, top));
}

/** The heart: a crystal in the middle of its chest, brighter as an attack gathers. */
function drawHeart(
	figure: Figure,
	[x, y]: Point,
	moment: Moment,
	{ crystal, stone }: Matter,
): void {
	let { isTired, thrust, view } = moment;
	let side = view === "side" ? 4 : 0;
	figure.mark(
		limb(
			[
				[x - 10, y - 5],
				[x - 6, y],
				[x - 9, y + 6],
			],
			0.7,
			0.7,
			stone[2]!,
		),
		limb(
			[
				[x + 9, y - 6],
				[x + 7, y + 2],
				[x + 10, y + 5],
			],
			0.7,
			0.7,
			stone[2]!,
		),
	);
	if (view === "up") {
		for (let [at, up, length] of [
			[-6, 2, 8],
			[5, 4, 9],
			[0, -4, 12],
		] as const)
			figure.draw(...shard([x + at, y + up], at * 5, length, 2.6, crystal));
		return;
	}
	let size = 4.4 + Math.max(0, -thrust) * 1.8;
	if (thrust < 0) {
		for (let ray of [30, 100, 150, 210, 260, 330]) {
			let from = reach([x + side, y], ray, size + 1);
			figure.mark(limb([from, reach(from, ray, 5)], 0.7, 0.5, crystal[1]!));
		}
	}
	let gem = (scale: number): Point[] => [
		[x + side, y - size * 1.4 * scale],
		[x + side + size * scale, y],
		[x + side, y + size * 1.4 * scale],
		[x + side - size * scale, y],
	];
	figure.draw(flat(gem(1), crystal[isTired ? 2 : 1]!));
	figure.mark(
		flat([gem(1)[0]!, gem(1)[1]!, gem(1)[2]!, [x + side, y]], crystal[2]!),
		flat(gem(0.5), crystal[isTired ? 1 : 0]!),
	);
}

/** The body of a guardian made of some matter. */
function guardianOf(matter: Matter, burden: (typeof BURDENS)[number]): Biped {
	let { crystal, stone, trim } = matter;
	let fist = (figure: Figure, [x, y]: Point): void => {
		figure.draw(...block([x, y], 7, 6.4, stone));
		figure.mark(
			limb(
				[
					[x - 4, y + 3],
					[x + 4, y + 3],
				],
				0.6,
				0.6,
				stone[2]!,
			),
		);
		figure.draw(...shard([x, y - 4], 0, 6, 2, crystal));
	};
	return {
		x: 44,
		feet: 66,
		leg: { length: 11, width: 5, apart: 7.4, tones: stone, foot: trim },
		torso: { width: 15, height: 12.5, tones: stone },
		arm: { length: 17, width: 4.6, tones: stone, hand: stone },
		shoulders: 16,
		neck: 6.6,
		style: "claw",
		head: (figure, at, moment) => drawHead(figure, at, moment, matter),
		clothes: (figure, at, moment) => {
			let [x, y] = at;
			let isSide = moment.view === "side";
			for (let side of isSide ? [-1] : [-1, 1]) {
				let shoulder: Point = [x + (isSide ? -3 : side * 14), y - 9];
				figure.draw(...block(shoulder, 7.4, 5.4, stone));
				burden(figure, shoulder, side, matter);
			}
			drawHeart(figure, at, moment, matter);
		},
		held: fist,
		other: fist,
	};
}

const GUARDIANS = MATTERS.map((matter, index) => guardianOf(matter, BURDENS[index]!));

/** Draws a guardian in a moment; its phase is the stratum it was made in. */
function drawGuardian(moment: Moment): Figure {
	let build = GUARDIANS[moment.phase % GUARDIANS.length]!;
	let sink = moment.isTired ? moment.sink + 3 : moment.sink;
	return drawBiped(new Figure(88, 72), build, { ...moment, sink });
}

/** The colors of the five. */
const PALETTE: Palette = {
	o: "#1d1626",
	a: "#a49cb4",
	b: "#6e6684",
	c: "#443e5a",
	"1": "#e8fcff",
	"2": "#62d0f4",
	"3": "#2c78b8",
	G: "#5a5270",
	H: "#3a344c",
	d: "#a8a888",
	e: "#74745c",
	f: "#48483c",
	"4": "#f0ffd0",
	"5": "#8ce06c",
	"6": "#3a9048",
	I: "#6ca848",
	J: "#3c6c34",
	g: "#a4c0b8",
	h: "#648884",
	k: "#385458",
	"7": "#e4fff4",
	"8": "#54e0c4",
	"9": "#1c8c94",
	K: "#4c7c58",
	L: "#2c5048",
	l: "#847078",
	m: "#54444c",
	n: "#302630",
	A: "#fff4b8",
	B: "#ffa838",
	C: "#d44c20",
	M: "#443640",
	N: "#2a2028",
	p: "#e8f0fc",
	q: "#a8b8d8",
	r: "#6478a4",
	D: "#ffffff",
	E: "#b4dcff",
	F: "#6494dc",
	P: "#ffffff",
	Q: "#c4d4ec",
};

/** The guardian, one for each stratum. There is a single one a day, so it has one coat. */
export const guardian: CreatureDrawing = {
	width: 88,
	height: 72,
	feet: [44, 66],
	shadow: 2.5,
	rest: "flat",
	draw: drawGuardian,
	palettes: { common: PALETTE, strong: PALETTE, rare: PALETTE, "rare-strong": PALETTE },
};
