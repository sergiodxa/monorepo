/**
 * The creatures of the buried forest: a spider with raised knees, a walking stump, a winged sprite, a
 * striped wasp and a hooded hunter with a crossbow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape, Tones } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, Figure, flat, limb, pixels, reach, rod } from "./figure";
import { drawEyes, drawHead, personAt } from "./human";

/** The measures of eight legs around a body. */
interface Legs {
	/** The middle of the body, and the line of its feet. */
	at: Point;
	feet: number;
	/** How far they reach to each side, and how high their knees are. */
	reach: number;
	knee: number;
	width: number;
	tones: Tones;
}

/** Draws the four legs on one side of a spider; the first pair is raised in a signal and struck out after. */
export function drawSpiderLegs(figure: Figure, legs: Legs, moment: Moment, side: number): void {
	let { at, feet, knee, reach: spread, tones, width } = legs;
	let { isHurt, step, thrust, view } = moment;
	let isSide = view === "side";
	for (let pair of [3, 2, 1, 0]) {
		let isFirst = pair === (view === "down" ? 3 : 0);
		let gait = (pair % 2 === 0 ? step : -step) * side;
		let lifted = Math.max(0, gait) * 2;
		let x: number;
		let y: number;
		if (isSide) {
			x = at[0] + (1.5 - pair) * spread * 0.62 + gait * 1.5 + (pair < 2 ? 2 : -2);
			y = feet - lifted - (side < 0 ? 2 : 0);
		} else {
			x = at[0] + side * spread * [0.8, 1.12, 1.12, 0.72][pair]!;
			y = feet - (3 - pair) * spread * 0.36 - lifted + gait;
		}
		let bend: Point = [
			isSide
				? (at[0] + x) / 2 + (x - at[0]) * 0.2
				: at[0] + side * spread * [0.6, 0.72, 0.8, 0.72][pair]!,
			(isSide ? at[1] : at[1] + (pair - 1.5) * 3) - knee,
		];
		let foot: Point = [x, y];
		if (isFirst && thrust < 0) {
			let up = -thrust;
			bend = [bend[0] + (isSide ? 3 * up : 0), bend[1] - 3 * up];
			foot = [x + (isSide ? 4 * up : side * -1), y + (bend[1] - 5 - y) * up];
		}
		if (isFirst && thrust > 0) {
			foot = isSide
				? [x + 4 * thrust, y]
				: [at[0] + side * spread * 0.35, y + (view === "up" ? -7 : 4) * thrust];
		}
		if (isHurt) foot = [foot[0] + (isSide ? 0 : -side * 2), foot[1]];
		figure.draw(
			limb([[at[0] + (isSide ? 0 : side * 2), at[1]], bend, foot], width, width * 0.75, tones),
		);
	}
}

/** The spider: a marked abdomen, a small head full of eyes, and high knees. */
function drawSpider(moment: Moment): Figure {
	let { isHurt, sink, thrust, view } = moment;
	let figure = new Figure(44, 34);
	let lunge = Math.max(0, thrust) * 3;
	let legs = { feet: 29, reach: 16, knee: 5, width: 1.25, tones: "bc" };
	let mark = (x: number, y: number): void => {
		figure.mark(
			flat(
				[
					[x - 3, y - 3],
					[x + 3, y - 3],
					[x, y],
				],
				"e",
			),
			flat(
				[
					[x, y - 0.5],
					[x + 3, y + 3],
					[x - 3, y + 3],
				],
				"e",
			),
			pixels(["d"], x - 2, y - 3),
		);
	};
	if (view === "side") {
		let x = 21 + lunge - (isHurt ? 2 : 0);
		drawSpiderLegs(figure, { ...legs, at: [x + 2, 20 + sink] }, moment, -1);
		figure.draw(ball(x - 6, 15 + sink, 9, 7.4, "abc"));
		mark(Math.round(x - 7), 15 + sink);
		drawSpiderLegs(figure, { ...legs, at: [x, 21 + sink] }, moment, 1);
		figure.head([x + 3, 21 + sink], () => {
			figure.draw(ball(x + 7, 19 + sink, 5.4, 4.8, "abc"));
			figure.draw(
				limb(
					[
						[x + 11, 21 + sink],
						[x + 12, 24.5 + sink],
					],
					1,
					0.6,
					"w",
				),
			);
			if (isHurt) figure.mark(pixels(["o.o", ".o.", "o.o"], x + 7, 17 + sink));
			else figure.mark(pixels(["ox.o", "xx.x", "...."], x + 7, 17 + sink));
		});
		return figure;
	}
	let isUp = view === "up";
	let head: Point = [22, isUp ? 11 + sink - lunge : 22 + sink + lunge * 0.7];
	let belly: Point = [22, isUp ? 19 + sink - lunge : 13 + sink];
	for (let side of [-1, 1]) {
		drawSpiderLegs(figure, { ...legs, at: [22, 18 + sink] }, moment, side);
	}
	let drawFace = (): void => {
		figure.draw(ball(head[0], head[1], 5.6, 4.8, "abc"));
		if (isUp) return;
		figure.draw(
			limb(
				[
					[head[0] - 2, head[1] + 4],
					[head[0] - 1.5, head[1] + 6.5],
				],
				1,
				0.7,
				"w",
			),
			limb(
				[
					[head[0] + 2, head[1] + 4],
					[head[0] + 1.5, head[1] + 6.5],
				],
				1,
				0.7,
				"w",
			),
		);
		if (isHurt) drawEyes(figure, [head[0], head[1] - 2], moment, [], 1);
		else {
			figure.mark(
				pixels(["x.x..x.x", ".xx..xx.", ".xx..xx."], head[0] - 4, Math.round(head[1] - 2)),
			);
		}
	};
	let neck: Point = [22, head[1] + (isUp ? 5 : -3)];
	if (isUp) figure.head(neck, drawFace);
	figure.draw(ball(belly[0], belly[1], 9, 8.4, "abc"));
	mark(22, Math.round(belly[1]));
	if (!isUp) figure.head(neck, drawFace);
	return figure;
}

/** The spider of the buried forest. */
export const spider: CreatureDrawing = {
	width: 44,
	height: 34,
	feet: [22, 30],
	shadow: 1.3,
	rest: "back",
	draw: drawSpider,
	palettes: coatsOf({
		a: "#a87cb8",
		b: "#6c4480",
		c: "#40284c",
		d: "#ffd0a0",
		e: "#f06848",
		f: "#983028",
		x: "#ff5040",
	}),
};

/** The treant's crown: leaves in clumps, with a broken branch. */
function drawCrown(figure: Figure, [x, y]: Point, { isHurt, view }: Moment): void {
	figure.draw(
		limb(
			[
				[x + 5, y - 2],
				[x + 8, y - 9],
				[x + 11, y - 11],
			],
			1.4,
			0.8,
			"bc",
		),
	);
	figure.draw(
		ball(x - 8, y + 1, 5, 4.4, "def"),
		ball(x + 8, y + 1, 5, 4.4, "def"),
		ball(x - 4, y - 4, 6, 5, "def"),
		ball(x + 4, y - 4, 6, 5, "def"),
		ball(x, y, 8, 4.6, "def"),
	);
	figure.mark(
		pixels(["d.d", ".d."], x - 9, y - 1),
		pixels(["f.f", ".f."], x + 4, y - 1),
		pixels(["f.f", ".f."], x - 2, y - 5),
		pixels(["rr", "rr"], x - 5, y - 6),
		pixels(["rr", "rr"], x + 7, y + 1),
	);
	if (isHurt && view !== "up") figure.mark(pixels(["d"], x - 12, y + 5));
}

/** The treant's face, hollowed in its trunk, and the grain of its bark. */
function drawBark(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isBare, isHurt, thrust, view } = moment;
	if (isBare) {
		figure.mark(
			flat(
				[
					[x - 6, y - 4],
					[x + 5, y - 5],
					[x + 6, y + 3],
					[x + 3, y + 7],
					[x + 1, y + 5],
					[x - 3, y + 8],
					[x - 6, y + 3],
				],
				"h",
			),
			flat(
				[
					[x + 3, y - 4],
					[x + 6, y - 4],
					[x + 6, y + 3],
					[x + 3, y + 6],
				],
				"a",
			),
		);
	}
	figure.mark(
		limb(
			[
				[x - 4.5, y + 2],
				[x - 4, y + 6],
			],
			0.5,
			0.5,
			"c",
		),
		limb(
			[
				[x + 4, y - 3],
				[x + 4.5, y + 5],
			],
			0.5,
			0.5,
			"f",
		),
	);
	if (view === "up") {
		figure.mark(ball(x, y + 1, 2.4, 3, "c"), ball(x, y + 1, 1.3, 1.8, "b"));
		return;
	}
	let face = view === "side" ? x + 3 : x;
	let eye = isHurt ? ["....", "oooo"] : ["ooo.", "oxxo", ".oo."];
	drawEyes(figure, [view === "side" ? x + 1 : x, y - 3], { ...moment, isHurt: false }, eye, 1);
	let mouth = thrust === 0 ? ["oooo", ".oo."] : ["oooooo", "oooooo", ".oooo."];
	figure.mark(pixels(mouth, Math.round(face - mouth[0]!.length / 2), Math.round(y + 2)));
}

const TREANT: Biped = {
	x: 24,
	feet: 42,
	leg: { length: 5, width: 2.6, apart: 4.4, tones: "bc", foot: "bc" },
	torso: { width: 7, height: 9, tones: "abc" },
	arm: { length: 11, width: 1.9, tones: "abc", hand: "bc" },
	shoulders: 8.5,
	neck: 5,
	style: "claw",
	head: drawCrown,
	clothes: drawBark,
	held: drawTwigs,
	other: (figure, hand, angle, moment) => drawTwigs(figure, hand, -angle, moment, -1),
};

/** The fingers of a branch. */
function drawTwigs(figure: Figure, hand: Point, angle: number, { view }: Moment, side = 1): void {
	let turn = view === "side" ? angle : angle * side;
	figure.draw(
		...[-38, 0, 38].map((spread) => rod(hand, turn + spread, 1, 5, 0.75, "bc")),
		ball(hand[0], hand[1], 2.3, 2.3, "bc"),
	);
	let [x, y] = reach(hand, turn + 38, 5);
	figure.draw(ball(x, y, 1.4, 1.2, "e"));
}

/** The walking tree of the buried forest. */
export const treant: CreatureDrawing = {
	width: 48,
	height: 48,
	feet: [24, 42],
	shadow: 1.5,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(48, 48), TREANT, moment),
	palettes: coatsOf(
		{
			a: "#c89868",
			b: "#885838",
			c: "#543424",
			d: "#98d050",
			e: "#489038",
			f: "#28582c",
			r: "#f05048",
			h: "#f0d8a0",
			x: "#ffd850",
		},
		{ rare: { r: "#ff78c8" }, "rare-strong": { r: "#ff78c8" } },
	),
};

/** A pair of clear wings behind a small body, raised or lowered by the frame. */
function drawWings(
	figure: Figure,
	[x, y]: Point,
	moment: Moment,
	size: number,
	tones: Tones,
): void {
	let { frame, isHurt, pose, view } = moment;
	let up = !isHurt && (frame % 2 === 0 || pose === "signal") ? 1 : 0;
	let sides = view === "side" ? [-1] : [-1, 1];
	for (let side of sides) {
		let root: Point = [x + side * 1.5, y - 2];
		let tip = reach(root, side * (up === 1 ? 50 : 82), size);
		let low = reach(root, side * (up === 1 ? 105 : 128), size * 0.7);
		figure.draw(limb([root, low], 1.2, size * 0.24, tones));
		figure.draw(limb([root, tip], 1.2, size * 0.32, tones));
	}
	if (view === "side") {
		let tip = reach([x, y - 2], up === 1 ? -20 : -110, size * 0.85);
		figure.draw(limb([[x, y - 2], tip], 1.2, size * 0.26, tones));
	}
}

const SPRITE: Biped = {
	x: 20,
	feet: 32,
	leg: { length: 5, width: 1.1, apart: 1.5, tones: "sS", foot: "sS" },
	torso: { width: 4, height: 3.8, tones: "abc" },
	arm: { length: 5.4, width: 1, tones: "sS", hand: "sS" },
	neck: 5.6,
	style: "claw",
	back: (figure, at, moment) => drawWings(figure, at, moment, 12, "wzZ"),
	clothes: (figure, [x, y]) => {
		figure.draw(
			flat(
				[
					[x - 3, y],
					[x + 3, y],
					[x + 5.5, y + 5],
					[x + 2, y + 4],
					[x, y + 6],
					[x - 2, y + 4],
					[x - 5.5, y + 5],
				],
				"b",
			),
		);
		figure.mark(
			limb(
				[
					[x - 3, y + 1],
					[x - 3.5, y + 3],
				],
				0.6,
				0.6,
				"a",
			),
		);
	},
	head: (figure, [x, y], moment) => {
		let { isHurt, view } = moment;
		let side = view === "side" ? 1 : 0;
		figure.draw(
			limb(
				[
					[x - 1, y - 4],
					[x - 1, y - 8],
					[x + 2, y - 9],
				],
				1,
				0.8,
				"e",
			),
		);
		if (view === "up") {
			figure.draw(ball(x, y, 6, 5.6, "def"));
			return;
		}
		figure.draw(ball(x, y, 6, 5.4, "sS"));
		figure.draw(
			ball(x - side * 2, y - 2.4, 6.2, 3.4, "def"),
			ball(x - 4.6 - side, y + 0.5, 1.8, 3.6, "ef"),
			...(side === 0 ? [ball(x + 4.6, y + 0.5, 1.8, 3.6, "ef")] : [ball(x - 3, y, 3.4, 4, "ef")]),
		);
		figure.mark(ball(x + side * 2.6, y + 2, 3.8, 3.2, "s"));
		let eye = ["oo"];
		if (side === 1)
			figure.mark(pixels(isHurt ? eye : ["o", "x"], Math.round(x + 4), Math.round(y + 1)));
		else {
			figure.mark(
				pixels(isHurt ? eye : ["o", "x"], Math.round(x - 3), Math.round(y + 1)),
				pixels(isHurt ? eye : ["o", "x"], Math.round(x + 2), Math.round(y + 1)),
				pixels(["r"], Math.floor(x), Math.round(y + 3)),
			);
		}
	},
	held: (figure, hand, _angle, { thrust }) => {
		if (thrust === 0) return;
		let size = Math.abs(thrust) * 2.4;
		figure.mark(
			ball(hand[0], hand[1], size + 0.8, size + 0.8, "y"),
			ball(hand[0], hand[1], size, size, "w"),
		);
	},
};

/** The sprite, whose song strengthens the others. */
export const sprite: CreatureDrawing = {
	width: 40,
	height: 36,
	feet: [20, 32],
	shadow: 0.6,
	lift: 7,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(40, 36), SPRITE, moment),
	palettes: coatsOf(
		{
			a: "#ffc0e0",
			b: "#e068a8",
			c: "#983878",
			d: "#e8f880",
			e: "#98d048",
			f: "#508838",
			s: "#ffe8d0",
			S: "#e0a888",
			z: "#c8f4ff",
			Z: "#78c0e8",
			x: "#3878d0",
			r: "#d04858",
			y: "#fff080",
		},
		{ strong: { s: "#d8d8f0", S: "#9898c0", z: "#d0b0c8", Z: "#906888" }, rare: { x: "#a030a0" } },
	),
};

/** The wasp: a striped abdomen that ends in a sting, and wings that never stop. */
function drawWasp(moment: Moment): Figure {
	let { frame, isHurt, sink, thrust, view } = moment;
	let figure = new Figure(32, 29);
	let stab = Math.max(0, thrust);
	let curl = Math.max(0, -thrust);
	let isRaised = frame % 2 === 0 && !isHurt;
	let y = 11 + sink * 1.2;
	let stripe = (shape: Shape, isStriped: (x: number, y: number) => boolean): Shape => {
		return (x, row) => {
			let key = shape(x, row);
			if (key === null) return null;
			if (!isStriped(x, row)) return key;
			return key === "c" ? "o" : "e";
		};
	};
	if (view === "side") {
		let x = 17 + stab * 1.6;
		let tail: Point = [x - 6.4 + stab * 7 + curl * 3.2, y + 7 + curl * 1.2 - stab * 0.8];
		let middle: Point = [x - 6.4 + stab * 2.4, y + 3.2];
		figure.draw(
			limb(
				[tail, [tail[0] + 0.8 + stab * 4 + curl * 2.4, tail[1] + 4.2 - stab * 2.4]],
				1,
				0.5,
				"w",
			),
		);
		figure.draw(
			stripe(limb([[x - 1.6, y + 0.8], middle, tail], 3.7, 2.1, "abc"), (column, row) => {
				return Math.floor((Math.hypot(column - x, row - y) + 1) / 2.2) % 2 === 1;
			}),
		);
		for (let leg of [0, 3]) {
			figure.draw(
				limb(
					[
						[x + leg, y + 3],
						[x + leg - 1, y + 6.4],
						[x + leg + 0.6, y + 8],
					],
					0.7,
					0.6,
					"e",
				),
			);
		}
		figure.draw(ball(x + 1.6, y + 0.8, 4, 3.5, "def"));
		figure.head([x + 3.2, y + 2.4], () => {
			figure.draw(ball(x + 6.4, y + 0.8, 3.9, 3.9, "abc"));
			figure.draw(
				limb(
					[
						[x + 7.2, y - 2.4],
						[x + 8.8, y - 5.6],
						[x + 11.2, y - 5.6],
					],
					0.5,
					0.5,
					"e",
				),
			);
			figure.draw(ball(x + 7.6, y, 1.9, 2.4, isHurt ? "f" : "x"));
			figure.mark(pixels(["w"], Math.round(x + 6.4), Math.round(y - 1.6)));
		});
		let tip: Point = isRaised ? [x - 4.8, y - 8] : [x - 8.8, y - 2.4];
		figure.draw(limb([[x + 0.8, y - 1.6], tip], 1.2, 2.9, "wzZ"));
		return figure;
	}
	let isUp = view === "up";
	let wings = (): void => {
		for (let side of [-1, 1]) {
			let tip: Point = isRaised ? [16 + side * 9.6, y - 5.6] : [16 + side * 11.2, y + 1.6];
			figure.draw(limb([[16 + side * 2.4, y], tip], 1.2, 3, "wzZ"));
		}
	};
	let striped = (from: Point, to: Point): Shape =>
		stripe(
			limb([from, to], 4, 2, "abc"),
			(_, row) => Math.floor((row - from[1] + 20) / 2.2) % 2 === 1,
		);
	if (!isUp) wings();
	let end: Point = [16, isUp ? y + 8.8 - stab * 5.6 : y + 8.8 + stab * 2.4 - curl * 2.4];
	figure.draw(limb([end, [16, end[1] + (isUp && stab > 0 ? 2.4 : 4.2)]], 1, 0.5, "w"));
	figure.draw(striped([16, y + 3.2], end));
	figure.draw(ball(16, y + 0.8, 4.3, 3.7, "def"));
	if (isUp) wings();
	let head = isUp ? y - 3.2 - stab * 1.6 : y - 0.8 + curl * 0.8;
	figure.head([16, head + 3.2], () => {
		for (let side of [-1, 1]) {
			figure.draw(
				limb(
					[
						[16 + side * 1.6, head - 2.4],
						[16 + side * 3.2, head - 6.4],
						[16 + side * 5, head - 6.4],
					],
					0.5,
					0.5,
					"e",
				),
			);
		}
		figure.draw(ball(16, head, 4.5, 3.9, "abc"));
		if (!isUp) {
			figure.draw(
				ball(13.1, head, 1.9, 2.4, isHurt ? "f" : "x"),
				ball(18.9, head, 1.9, 2.4, isHurt ? "f" : "x"),
			);
			figure.mark(
				pixels(["w"], 12, Math.round(head - 1.6)),
				pixels(["w"], 18, Math.round(head - 1.6)),
			);
			figure.mark(pixels(["oo"], 15, Math.round(head + 2)));
		}
	});
	return figure;
}

/** The wasp of the buried forest. */
export const wasp: CreatureDrawing = {
	width: 32,
	height: 29,
	feet: [16, 26],
	shadow: 0.5,
	lift: 8,
	rest: "back",
	draw: drawWasp,
	palettes: coatsOf(
		{
			a: "#fff088",
			b: "#f0b828",
			c: "#a86818",
			d: "#a07048",
			e: "#3c2c34",
			f: "#543028",
			z: "#d0ecf8",
			Z: "#88b4d0",
			x: "#c02838",
		},
		{
			strong: { e: "#2c1c38", x: "#ff4b4b" },
			rare: { e: "#2c4868" },
			"rare-strong": { e: "#482868" },
		},
	),
};

/** A hunter's hood over the character's head, with only the eyes in sight. */
function drawHood(figure: Figure, [x, y]: Point, moment: Moment): void {
	drawHead(figure, [x, y], moment, "cropped");
	let { view } = moment;
	if (view === "up") {
		figure.draw(
			ball(x, y - 0.5, 8, 7.6, "def"),
			flat(
				[
					[x - 4, y + 4],
					[x + 4, y + 4],
					[x, y + 11],
				],
				"f",
			),
		);
		return;
	}
	let isSide = view === "side";
	let face = ball(x + (isSide ? 3.5 : 0), y + 3, isSide ? 5 : 5.6, 3.6, "s");
	let cloth = [
		ball(x - (isSide ? 0.5 : 0), y - 0.5, 8, 7.6, "def"),
		flat(
			[
				[x - (isSide ? 7 : 2), y - (isSide ? 1 : 6)],
				[x + (isSide ? -9 : 0), y - (isSide ? 9 : 11)],
				[x + (isSide ? 2 : 5), y - 6],
			],
			"d",
		),
	];
	figure.draw(
		...cloth.map(
			(shape): Shape =>
				(column, row) =>
					face(column, row) === null ? shape(column, row) : null,
		),
	);
	figure.draw(...(isSide ? [ball(x + 4, y + 6, 4, 2, "rR")] : [ball(x, y + 6, 5.4, 2.2, "rR")]));
}

/** A crossbow, with its bolt while it is loaded. */
function drawCrossbow(figure: Figure, hand: Point, angle: number, { thrust }: Moment): void {
	let isLoaded = thrust <= 0;
	let nose = reach(hand, angle, 5);
	let tips = [-90, 90].map((side) => reach(reach(nose, angle + side, 6), angle + 180, 2.5));
	let string = isLoaded ? reach(hand, angle, -1) : reach(hand, angle, 2.5);
	figure.draw(rod(hand, angle, -3, 6, 1.2, "kK"));
	figure.draw(limb([tips[0]!, nose, tips[1]!], 1, 1, "mM"));
	figure.mark(limb([tips[0]!, string, tips[1]!], 0.55, 0.55, "w"));
	if (isLoaded) figure.mark(rod(hand, angle, 0, 8, 0.6, "y"));
}

const HUNTER: Biped = {
	...personAt([22, 34]),
	style: "shoot",
	head: drawHood,
	back: (figure, [x, y], { step, view }) => {
		let back = view === "side" ? -3 : 0;
		figure.draw(
			flat(
				[
					[x - 4, y - 5],
					[x + 4 + back, y - 5],
					[x + 7 + back * 2, y + 6 + step * 0.5],
					[x + back, y + 7],
					[x - 7 + back * 0.5, y + 6 - step * 0.5],
				],
				"e",
			),
			flat(
				[
					[x + 1 + back, y - 4],
					[x + 4 + back, y - 5],
					[x + 7 + back * 2, y + 6],
				],
				"f",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x - 4, y - 3],
					[x + 3, y + 2],
				],
				0.8,
				0.8,
				"K",
			),
		);
		figure.mark(pixels(["yy"], x - 1, Math.floor(y)));
	},
	held: drawCrossbow,
};

/** The hunter, who waits among the leaves. */
export const hunter: CreatureDrawing = {
	width: 44,
	height: 42,
	feet: [22, 34],
	shadow: 1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(44, 42), HUNTER, moment),
	palettes: coatsOf({
		a: "#c09870",
		b: "#886040",
		c: "#54382c",
		d: "#78b060",
		e: "#3c7848",
		f: "#234c38",
		h: "#403440",
		l: "#786878",
		H: "#2c2430",
		s: "#e8b888",
		S: "#b07850",
		k: "#c08850",
		K: "#704424",
		m: "#c8d0dc",
		M: "#707c94",
		r: "#d84840",
		R: "#902838",
		y: "#f8d050",
		x: "#403020",
	}),
};
