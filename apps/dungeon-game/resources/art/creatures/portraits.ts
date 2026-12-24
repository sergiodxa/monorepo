/**
 * Portraits for dialogues: the one who went before and the three keepers, from the chest up, in the same
 * colors as their figures. Each has a face at rest, one that speaks and one that blinks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "../item";
import type { Grid, Palette } from "../sprite";

import { flip } from "../sprite";

import type { Point, Shape } from "./figure";

import { ball, curve, Figure, flat, limb, MARGIN, pixels } from "./figure";

/** What a face is doing. */
export type Expression = "rest" | "speaks" | "blinks";

/** The width and height of a portrait, in units of the game. */
export const PORTRAIT_SIZE = 48;

/** Who has a portrait. */
export type PortraitId = "forerunner" | "keeper-guild" | "keeper-smith" | "keeper-shop";

/** How a person is drawn from the chest up. */
interface Sitter {
	palette: Palette;
	/** Draws behind the head: long hair, a cape. */
	back?: (figure: Figure) => void;
	/** Draws the shoulders and what covers them. */
	clothes: (figure: Figure) => void;
	/** Draws over the face: hair, a hat, a beard. */
	front: (figure: Figure, expression: Expression) => void;
	/** The brow over the left eye, which gives the face its mood. */
	brow: Grid;
	/** The left eye open, for one who looks at others in their own way. */
	eye?: Grid;
	/** The mouth at rest, for one who smiles. */
	mouth?: Grid;
}

/** The middle of the head. */
const HEAD: Point = [24, 21];

/** The left eye open, and shut. */
const EYES: Readonly<Record<"open" | "shut", Grid>> = {
	open: ["ooooo", "owxxo", "owxko", ".wxk."],
	shut: [".....", ".....", "ooooo", ".SSS."],
};

/** Draws a pair of pieces, the left one as given and the right one mirrored. */
function pair(figure: Figure, grid: Grid, apart: number, y: number): void {
	let width = grid[0]!.length;
	figure.mark(pixels(grid, HEAD[0] - apart - width, y), pixels(flip(grid), HEAD[0] + apart, y));
}

/** Draws the skin of a face with its ears, its nose, its eyes and its mouth. */
function drawFace(
	figure: Figure,
	expression: Expression,
	{ brow, eye = EYES.open, mouth: closed = ["oooo", ".SS."] }: Sitter,
): void {
	let [x, y] = HEAD;
	for (let side of [-1, 1]) figure.draw(ball(x + side * 11.4, y + 3, 2.6, 3.2, "sS"));
	figure.draw(ball(x, y, 11.6, 11, "s"), ball(x, y + 3.4, 10.4, 9, "s"));
	figure.mark(
		(column, row) => {
			let isFace = Math.hypot((column - x) / 10.4, (row - y - 3.4) / 9) <= 1;
			return isFace && Math.hypot((column - x + 1.6) / 10.6, (row - y - 1.6) / 9) > 1 ? "S" : null;
		},
		pixels(["ss", "SS"], x - 1, y + 5),
	);
	pair(figure, expression === "blinks" ? EYES.shut : eye, 2, y + 1);
	pair(figure, brow, 1, y - 3);
	let mouth = expression === "speaks" ? ["oooooo", ".orro.", "..oo.."] : closed;
	figure.mark(pixels(mouth, x - mouth[0]!.length / 2, y + 8));
}

/** Shoulders and a chest in the light, the middle and the shade of a color. */
function shoulders(wide: number, tones: string): Shape[] {
	let [x] = HEAD;
	return [
		limb(
			curve([
				[x - wide, 48],
				[x - wide + 3, 40],
				[x, 37.5],
				[x + wide - 3, 40],
				[x + wide, 48],
			]),
			5,
			5,
			tones,
		),
		ball(x, 48, wide, 10, tones),
	];
}

/** Locks of hair from the top of the head to their tips. */
function locks(
	places: ReadonlyArray<readonly [from: Point, to: Point, wide: number]>,
	tones: string,
): Shape[] {
	return places.map(([from, to, wide]) => limb([from, to], wide, 0.6, tones));
}

/** The hair on the top of a head, short enough to leave the forehead free. */
function crown(low: number, tones: string): Shape {
	let hair = ball(HEAD[0], HEAD[1] - 2, 12.8, 12, tones);
	return (x, y) => (y < low + Math.abs(x - HEAD[0]) * 0.32 ? hair(x, y) : null);
}

const FORERUNNER: Sitter = {
	palette: {
		o: "#1d1626",
		s: "#fbdcc8",
		S: "#dc9c8c",
		w: "#ffffff",
		x: "#b4bec8",
		k: "#586470",
		r: "#a83848",
		p: "#f4b0a4",
		h: "#f0dcb0",
		H: "#c8a078",
		l: "#fff8e4",
		a: "#4c4654",
		b: "#322c3a",
		c: "#211c28",
		d: "#2c9468",
		e: "#175c44",
	},
	back: (figure) => {
		figure.draw(
			...locks(
				[
					[[17, 14], [6, 45], 7],
					[[31, 14], [42, 45], 7],
					[[13, 20], [11, 48], 6],
					[[35, 20], [37, 48], 6],
				],
				"hH",
			),
		);
	},
	clothes: (figure) => {
		figure.draw(...shoulders(14, "abc"));
		figure.mark(
			flat(
				[
					[19, 36],
					[29, 36],
					[24, 48],
				],
				"w",
			),
		);
		for (let side of [-1, 1]) {
			figure.draw(
				flat(
					[
						[24 + side * 4, 34],
						[24 + side * 10, 37],
						[24 + side * 8, 41],
						[24 + side * 2, 48],
						[24 + side * 1.4, 45],
						[24 + side * 5, 38],
					],
					side < 0 ? "d" : "e",
				),
			);
		}
		figure.mark(pixels([".dd.", "odeo", ".de.", ".de.", "odeo", "odeo", "odeo"], 22, 39));
	},
	front: (figure) => {
		figure.mark(pixels(["ppp"], 13, 27), pixels(["ppp"], 32, 27), pixels(["o"], 31, 28));
		figure.draw(
			crown(12, "lhH"),
			...locks(
				[
					[[17, 11], [11, 36], 3.8],
					[[32, 11], [37, 36], 3.8],
					[[22, 9], [14, 20], 3.4],
					[[23, 9], [34, 20], 3.4],
				],
				"lhH",
			),
		);
	},
	brow: ["HH...", "..HHH"],
	eye: ["ooooo.", "oSSSSo", "owxkxo", "..xkx."],
	mouth: ["....o", "oooo.", ".SS.."],
};

const GUILD: Sitter = {
	palette: {
		o: "#1d1626",
		s: "#f8c8a0",
		S: "#cc8868",
		w: "#ffffff",
		x: "#8890a8",
		k: "#404860",
		r: "#a83848",
		h: "#4c4458",
		H: "#2c2636",
		l: "#787088",
		a: "#ffffff",
		b: "#e0e4f4",
		c: "#a8b0d0",
		d: "#b84050",
		e: "#701c34",
		y: "#f8d050",
		Y: "#a87028",
		q: "#e8f0ff",
	},
	clothes: (figure) => {
		figure.draw(...shoulders(14, "abc"));
		figure.draw(
			flat(
				[
					[12, 48],
					[15, 40],
					[22, 40],
					[24, 48],
				],
				"d",
			),
			flat(
				[
					[36, 48],
					[33, 40],
					[26, 40],
					[24, 48],
				],
				"e",
			),
		);
		figure.draw(
			flat(
				[
					[17, 35],
					[23, 39],
					[19, 43],
				],
				"a",
			),
			flat(
				[
					[31, 35],
					[25, 39],
					[29, 43],
				],
				"b",
			),
		);
		figure.draw(
			flat(
				[
					[24, 39],
					[19.5, 36.6],
					[19.5, 42],
				],
				"H",
			),
			flat(
				[
					[24, 39],
					[28.5, 36.6],
					[28.5, 42],
				],
				"H",
			),
			ball(24, 39.2, 1.6, 1.6, "h"),
		);
	},
	front: (figure, expression) => {
		figure.draw(
			crown(12, "hH"),
			...locks(
				[
					[[17, 11], [12.4, 22], 2.8],
					[[31, 11], [35.6, 22], 2.8],
					[[19, 11], [13.6, 16], 3.4],
					[[20, 11], [33, 14.4], 3.6],
				],
				"hH",
			),
		);
		figure.mark(
			limb(
				curve([
					[18, 12.4],
					[21, 8.6],
					[27, 7.4],
				]),
				0.6,
				0.6,
				"l",
			),
			limb(
				curve([
					[21, 13],
					[25, 10.4],
					[31, 11],
				]),
				0.6,
				0.6,
				"l",
			),
			limb(
				[
					[18, 13.6],
					[16.6, 8],
				],
				0.5,
				0.5,
				"H",
			),
		);
		figure.draw(
			limb(
				curve([
					[24, 28.4],
					[19.6, 28],
					[16.4, 30],
					[14, 28],
				]),
				1.6,
				0.7,
				"hH",
			),
			limb(
				curve([
					[24, 28.4],
					[28.4, 28],
					[31.6, 30],
					[34, 28],
				]),
				1.6,
				0.7,
				"hH",
			),
		);
		if (expression === "speaks") figure.draw(ball(24, 31.2, 2.2, 0.9, "r"));
		let glass: Shape = (x, y) => {
			let far = Math.hypot(x - 28.6, y - 24);
			return far > 4.4 || far < 3.4 ? null : "y";
		};
		figure.mark(
			glass,
			limb(
				[
					[32.6, 25],
					[35, 33],
					[33, 42],
				],
				0.5,
				0.5,
				"Y",
			),
			pixels(["q"], 31, 21),
		);
	},
	brow: [".HHHH", "HH..."],
};

const SMITH: Sitter = {
	palette: {
		o: "#1d1626",
		s: "#a86c48",
		S: "#744030",
		w: "#ffffff",
		x: "#a87830",
		k: "#4c3018",
		r: "#a83848",
		h: "#483c4c",
		H: "#2a2230",
		l: "#6c6078",
		a: "#a8a8b4",
		b: "#787888",
		c: "#4c4c60",
		d: "#b87840",
		e: "#744424",
		y: "#e0b050",
		p: "#e05848",
		P: "#90283c",
		q: "#ffa890",
	},
	clothes: (figure) => {
		figure.draw(...shoulders(17, "abc"));
		figure.draw(
			flat(
				[
					[14, 48],
					[16, 40],
					[32, 40],
					[34, 48],
				],
				"d",
			),
			flat(
				[
					[26, 48],
					[28, 40],
					[32, 40],
					[34, 48],
				],
				"e",
			),
		);
		figure.draw(
			limb(
				[
					[16, 41],
					[12, 35.6],
				],
				1.8,
				1.8,
				"de",
			),
			limb(
				[
					[32, 41],
					[36, 35.6],
				],
				1.8,
				1.8,
				"e",
			),
		);
		figure.mark(ball(17.6, 42, 1.2, 1.2, "y"), ball(30.4, 42, 1.2, 1.2, "y"));
	},
	front: (figure, expression) => {
		figure.draw(
			limb(
				curve([
					[12.4, 22],
					[13.6, 30],
					[19, 36],
					[24, 38],
					[29, 36],
					[34.4, 30],
					[35.6, 22],
				]),
				2.2,
				2.2,
				"hH",
			),
			ball(24, 34, 9, 6, "hH"),
			ball(19.6, 29, 4.6, 2.2, "lh"),
			ball(28.4, 29, 4.6, 2.2, "hH"),
		);
		figure.mark(
			expression === "speaks"
				? ball(24, 32.6, 3, 1.8, "o")
				: limb(
						[
							[22, 32],
							[26, 32],
						],
						0.6,
						0.6,
						"o",
					),
		);
		if (expression === "speaks") figure.mark(ball(24, 33, 1.8, 0.9, "r"));
		figure.mark(ball(24, 26.4, 2.4, 1.6, "S"), ball(23.6, 25.8, 1.8, 1.2, "s"));
		let cloth = crown(16, "pP");
		figure.draw(
			cloth,
			limb(
				[
					[36, 14],
					[43, 12],
				],
				2.2,
				1,
				"pP",
			),
			limb(
				[
					[36, 15],
					[42, 19],
				],
				2,
				0.8,
				"P",
			),
		);
		figure.draw(
			limb(
				curve([
					[11.6, 17],
					[18, 14.6],
					[24, 14],
					[30, 14.6],
					[36.4, 17],
				]),
				1.6,
				1.6,
				"qpP",
			),
		);
		figure.mark(
			...[
				[18, 9],
				[24, 7],
				[30, 9.4],
			].map(([x, y]) => pixels(["q"], x!, y!)),
		);
	},
	brow: ["HHHHH", "HHHHH"],
};

const SHOP: Sitter = {
	palette: {
		o: "#1d1626",
		s: "#ffe0c4",
		S: "#e0a088",
		w: "#ffffff",
		x: "#48b868",
		k: "#1c6848",
		r: "#c84858",
		h: "#d85830",
		H: "#983020",
		l: "#ff9858",
		a: "#a8d8f8",
		b: "#6cacdc",
		c: "#4070a8",
		z: "#8868d0",
		Z: "#40307c",
		y: "#ffd850",
		Y: "#b08018",
		g: "#ff9890",
		i: "#58d078",
	},
	back: (figure) => {
		figure.draw(
			limb(
				curve([
					[34, 16],
					[42, 22],
					[42, 32],
					[38, 41],
				]),
				5,
				1.6,
				"lhH",
			),
		);
	},
	clothes: (figure) => {
		figure.draw(...shoulders(12, "abc"));
		figure.draw(
			limb(
				curve([
					[16, 37.6],
					[20, 40.4],
					[24, 41.2],
					[28, 40.4],
					[32, 37.6],
				]),
				1.8,
				1.8,
				"wa",
			),
		);
		figure.draw(
			limb(
				[
					[24, 42],
					[24, 45],
				],
				0.8,
				0.8,
				"Y",
			),
			ball(24, 46, 2, 2, "i"),
		);
	},
	front: (figure) => {
		pair(figure, ["g.g", ".g."], 5, 27);
		figure.draw(
			crown(17, "lhH"),
			...locks(
				[
					[[17, 14], [12.6, 29], 3.6],
					[[31, 14], [35.4, 27], 3.2],
					[[24, 13], [17, 20], 3.4],
					[[25, 13], [30, 19], 3],
				],
				"lhH",
			),
		);
		figure.draw(
			flat(
				[
					[13, 13],
					[17, 6],
					[24, 1.6],
					[35, 1.2],
					[38, 5],
					[31, 4.6],
					[35, 13],
				],
				"z",
			),
			flat(
				[
					[27, 13],
					[28, 4],
					[35, 1.2],
					[38, 5],
					[31, 4.6],
					[35, 13],
				],
				"Z",
			),
		);
		figure.draw(
			limb(
				curve([
					[4, 15],
					[13, 12.6],
					[24, 12],
					[35, 12.6],
					[44, 15],
				]),
				2.6,
				2.6,
				"zzZ",
			),
		);
		figure.mark(
			limb(
				curve([
					[14, 9.4],
					[24, 8.4],
					[34.4, 9.4],
				]),
				1.2,
				1.2,
				"y",
			),
			pixels(["YYY", "Y.Y", "YYY"], 22, 7),
		);
	},
	brow: [".HHH.", "....."],
};

const SITTERS: Readonly<Record<PortraitId, Sitter>> = {
	forerunner: FORERUNNER,
	"keeper-guild": GUILD,
	"keeper-smith": SMITH,
	"keeper-shop": SHOP,
};

/** The portrait of someone with an expression. */
export function drawPortrait(id: PortraitId, expression: Expression): Drawing {
	let sitter = SITTERS[id];
	let { back, clothes, front, palette } = sitter;
	let figure = new Figure(PORTRAIT_SIZE, PORTRAIT_SIZE);
	back?.(figure);
	figure.draw(
		limb(
			[
				[HEAD[0], 27],
				[HEAD[0], 38],
			],
			4,
			4.6,
			"S",
		),
	);
	clothes(figure);
	drawFace(figure, expression, sitter);
	front(figure, expression);
	let rows = figure.grid().slice(MARGIN, -MARGIN);
	return { grid: rows.map((row) => row.slice(MARGIN, -MARGIN)), palette };
}
