/**
 * The wanderers, larger than whoever lives on the floors they visit: a hooded ringer with a bell on a
 * chain, a moth that carries a lit lantern under it, and a ram whose fleece is the rock of a quarry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, curve, Figure, flat, limb, pixels, reach } from "./figure";

/** A bell hung by its crown from a point, its mouth toward an angle in degrees from the top. */
function drawBell(figure: Figure, hung: Point, angle: number): void {
	let across = (along: number, side: number): Point =>
		reach(reach(hung, angle, along), angle + 90, side);
	let wall = (from: number, to: number): Point[] => [
		across(1, from * 3),
		across(4, from * 5),
		across(11, from * 6),
		across(14, from * 8.5),
		across(14, to * 8.5),
		across(11, to * 6),
		across(4, to * 5),
		across(1, to * 3),
	];
	figure.draw(ball(...across(15.5, 0), 2.2, 2.2, "kK"));
	figure.draw(ball(...across(0, 0), 1.8, 1.8, "gG"), flat(wall(-1, 1), "g"));
	let isLit = Math.cos(((angle + 90) * Math.PI) / 180) > 0 ? 1 : -1;
	figure.mark(
		flat(wall(0.2 * isLit, isLit), "G"),
		limb([across(5, -3 * isLit), across(11, -4 * isLit)], 0.9, 0.9, "h"),
		limb([across(11.5, -6.5), across(11.5, 6.5)], 0.6, 0.6, "k"),
	);
}

const RINGER: Biped = {
	x: 30,
	feet: 52,
	leg: { length: 10, width: 2.6, apart: 4, tones: "cc", foot: "kK" },
	torso: { width: 9, height: 9.5, tones: "abc" },
	arm: { length: 9, width: 2.7, tones: "abc", hand: "sS" },
	neck: 6,
	style: "swing",
	back: (figure, [x, y], { step }) => {
		figure.draw(
			flat(
				[
					[x - 8, y - 7],
					[x + 8, y - 7],
					[x + 11 + step, y + 11],
					[x + 5, y + 9],
					[x, y + 12],
					[x - 5, y + 9],
					[x - 11 + step, y + 11],
				],
				"c",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		figure.draw(
			flat(
				[
					[x - 8, y],
					[x + 8, y],
					[x + 9, y + 10],
					[x + 4, y + 12],
					[x, y + 10],
					[x - 4, y + 12],
					[x - 9, y + 10],
				],
				"b",
			),
		);
		figure.mark(
			flat(
				[
					[x + 3, y + 1],
					[x + 8, y + 1],
					[x + 9, y + 10],
					[x + 5, y + 11],
				],
				"c",
			),
		);
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x - 8, y + 1],
					[x + 8, y + 1],
				],
				1.1,
				1.1,
				"e",
			),
			...[-5, 0, 5].map((side) => pixels([".g.", "ggG", "gGG"], x + side - 1, y + 2)),
		);
	},
	head: (figure, [x, y], { isHurt, isTired, view }) => {
		let lean = view === "side" ? 1 : 0;
		figure.draw(
			ball(x, y, 8, 8, "abc"),
			flat(
				[
					[x - 6, y - 4],
					[x - 3 - lean * 4, y - 13],
					[x + 5, y - 5],
				],
				"b",
			),
			ball(x, y + 5, 8.6, 3.4, "bc"),
		);
		if (view === "up") return;
		let [faceX, faceY]: Point = [x + lean * 3, y + 1];
		figure.mark(ball(faceX, faceY, 5 - lean, 5, "o"));
		if (isHurt) {
			figure.mark(pixels(["x.x", ".x.", "x.x"], Math.round(faceX - 1), Math.round(faceY - 1)));
			return;
		}
		let eye = isTired ? ["xx"] : ["xx", "xx"];
		let at = Math.round(faceY - 1);
		figure.mark(pixels(eye, Math.round(faceX + (lean === 1 ? 0 : 1)), at));
		if (lean === 0) figure.mark(pixels(eye, Math.round(faceX - 3), at));
	},
	held: (figure, hand, angle, { frame, thrust, view }) => {
		let swings = thrust === 0 ? 180 + (frame % 2 === 0 ? 4 : -4) : angle;
		if (view === "down" && thrust > 0) swings = 175;
		let hung = reach(hand, swings, thrust === 0 ? 0 : 5);
		figure.draw(limb([hand, hung], 0.9, 0.9, "kK"));
		drawBell(figure, hung, swings);
	},
};

/** The bellringer. */
export const bellringer: CreatureDrawing = {
	width: 64,
	height: 60,
	feet: [30, 52],
	shadow: 1.4,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(64, 60), RINGER, moment),
	palettes: coatsOf({
		a: "#8c7ca8",
		b: "#5c4c80",
		c: "#382c58",
		d: "#e8c878",
		e: "#a83848",
		f: "#5e2038",
		g: "#e8b850",
		G: "#a06828",
		h: "#fff0b0",
		k: "#807888",
		K: "#484050",
		s: "#d8d0b8",
		S: "#988c80",
		x: "#ffd860",
	}),
};

/** Half of the moth's wings, spread to a side as far as a beat takes them. */
function wingsOf([x, y]: Point, side: number, beat: number): Shape[] {
	let tip: Point = [x + side * (18 - beat * 3), y - 9 - beat * 7];
	let low: Point = [x + side * (12 - beat * 2), y + 11 - beat * 5];
	return [
		flat([[x + side * 2, y + 1], [x + side * 11, y + 1], low, [x + side * 5, y + 8]], "c"),
		flat(
			[
				[x + side * 2, y - 3],
				[x + side * 7, y - 6 - beat * 4],
				[x + side * (13 - beat * 2), y - 11 - beat * 6],
				tip,
				[x + side * (19 - beat * 2), y - 3 - beat * 5],
				[x + side * (14 - beat * 2), y + 3 - beat * 4],
				[x + side * 7, y + 4],
			],
			"b",
		),
	];
}

/** The moth's wings with the eye drawn on each, which stares when they open. */
function drawWings(figure: Figure, at: Point, beat: number, sides: ReadonlyArray<number>): void {
	let [x, y] = at;
	for (let side of sides) {
		figure.draw(...wingsOf(at, side, beat));
		let eye: Point = [x + side * (12 - beat), y - 3 - beat * 5];
		figure.mark(
			ball(eye[0], eye[1], 3.6, 3.6, "a"),
			ball(eye[0], eye[1], 2.2, 2.2, "e"),
			pixels(["w"], Math.round(eye[0] - 1), Math.round(eye[1] - 1)),
			ball(x + side * 9, y + 6 - beat * 3, 1.6, 1.6, "a"),
		);
	}
}

/** The lantern the moth carries: bright while it attacks, and nearly out when it is tired or hurt. */
function drawLantern(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust }: Moment): void {
	let isOut = isHurt || isTired;
	let size = 5 + Math.abs(thrust) * 1.2;
	if (thrust !== 0 && !isOut) figure.mark(ball(x, y, size + 3.4, size + 3.4, "G"));
	figure.draw(
		limb(
			[
				[x - 3, y - size - 1],
				[x + 3, y - size - 1],
			],
			1.2,
			1.2,
			"k",
		),
		ball(x, y, size, size, isOut ? "G" : "g"),
		limb(
			[
				[x - 3, y + size + 0.5],
				[x + 3, y + size + 0.5],
			],
			1.2,
			1.2,
			"k",
		),
	);
	figure.mark(ball(x, y + 0.5, size * 0.5, size * 0.62, isOut ? "g" : "h"));
	for (let side of [-1, 1]) {
		figure.mark(
			limb(
				[
					[x + side * size * 0.7, y - size + 1],
					[x + side * size * 0.7, y + size - 1],
				],
				0.5,
				0.5,
				"k",
			),
		);
	}
}

/** The moth: wide wings with an eye on each, a collar of fur, feathered horns and its lantern. */
function drawMoth(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, thrust, view } = moment;
	let figure = new Figure(56, 52);
	let gather = Math.max(0, -thrust);
	let burst = Math.max(0, thrust);
	let isMoving = pose === "idle" || pose === "walk" || isTired;
	let beat = isMoving ? 1 - (frame % 2) * 1.2 : 1.2 * gather - burst * 0.4;
	if (isHurt) beat = -0.4;
	let [x, y]: Point = [28 + (view === "side" ? burst * 3 : 0), 21 + sink - gather * 2 + burst * 3];
	let isSide = view === "side";
	let isUp = view === "up";
	if (!isUp) drawWings(figure, [x - (isSide ? 3 : 0), y], beat, isSide ? [-1] : [-1, 1]);
	let hangs: Point = [x - (isSide ? 2 : 0) - gather * (isSide ? 2 : 0), y + 16];
	figure.draw(limb([[x, y + 4], hangs], 4.6, 1.6, "def"));
	drawLantern(figure, [hangs[0], hangs[1] + 5], moment);
	figure.draw(ball(x, y + 1, 5.4, 5, "def"));
	if (isUp) drawWings(figure, [x, y], beat, [-1, 1]);
	let front: Point = [x + (isSide ? 4 : 0), y - 5];
	figure.head([front[0], front[1] + 4], () => {
		let horns = isSide ? [1, 1.7] : [-1, 1];
		for (let side of horns) {
			let tip: Point = [front[0] + side * 7, front[1] - 9 + burst * 2];
			figure.draw(
				limb(
					curve([[front[0] + side * 2, front[1] - 3], [front[0] + side * 3, front[1] - 8], tip]),
					1.6,
					0.7,
					"de",
				),
			);
		}
		figure.draw(ball(front[0], front[1], 5.6, 5, "def"));
		if (isUp) return;
		let eyes = isSide ? [2] : [-3, 3];
		for (let side of eyes) {
			figure.mark(ball(front[0] + side, front[1], 1.9, 2.4, isHurt ? "f" : "x"));
			if (!isHurt) {
				figure.mark(pixels(["w"], Math.round(front[0] + side - 1), Math.round(front[1] - 2)));
			}
		}
	});
	if (isSide) {
		let raised = beat;
		figure.draw(
			flat(
				[
					[x + 1, y - 2],
					[x - 4, y - 11 - raised * 5],
					[x - 14, y - 12 - raised * 6],
					[x - 16, y - 2 - raised * 4],
					[x - 6, y + 4],
				],
				"b",
			),
		);
		let eye: Point = [x - 9, y - 5 - raised * 4];
		figure.mark(
			ball(eye[0], eye[1], 3.4, 3.4, "a"),
			ball(eye[0], eye[1], 2, 2, "e"),
			pixels(["w"], Math.round(eye[0] - 1), Math.round(eye[1] - 1)),
		);
	}
	return figure;
}

/** The lantern moth. */
export const lanternMoth: CreatureDrawing = {
	width: 56,
	height: 52,
	feet: [28, 48],
	shadow: 1,
	lift: 6,
	rest: "flat",
	draw: drawMoth,
	palettes: coatsOf({
		a: "#f0c8a0",
		b: "#a86070",
		c: "#6c3458",
		d: "#fff0d8",
		e: "#c8a080",
		f: "#806058",
		g: "#ffc048",
		G: "#d87830",
		h: "#fffbd0",
		k: "#584048",
		x: "#302848",
	}),
};

/** A horn that curls around itself beside a head, toward a side. */
function hornOf([x, y]: Point, side: number, size: number): Shape {
	let turns = Array.from({ length: 9 }, (_, index): Point => {
		let angle = -Math.PI / 2 + (index / 8) * Math.PI * 1.75;
		let far = size * (1 - index * 0.075);
		return [x + side * Math.cos(angle) * far, y + Math.sin(angle) * far];
	});
	return limb(turns, size * 0.44, size * 0.14, "deF");
}

/** The blocks of rock over the ram's back, which stand up while it gathers strength. */
function rocksOf(blocks: ReadonlyArray<readonly [x: number, y: number, size: number]>): Shape[] {
	return blocks.map(([x, y, size]) =>
		flat(
			[
				[x - size, y + size * 0.7],
				[x - size * 0.8, y - size * 0.6],
				[x, y - size],
				[x + size * 0.9, y - size * 0.5],
				[x + size, y + size * 0.7],
			],
			"b",
		),
	);
}

/** Lights the top of each block, and opens a crack in it. */
function dressRocks(
	figure: Figure,
	blocks: ReadonlyArray<readonly [x: number, y: number, size: number]>,
): void {
	for (let [x, y, size] of blocks) {
		figure.mark(
			flat(
				[
					[x - size * 0.7, y - size * 0.4],
					[x, y - size * 0.8],
					[x + size * 0.6, y - size * 0.4],
					[x, y - size * 0.1],
				],
				"a",
			),
			flat(
				[
					[x + size * 0.2, y + size * 0.6],
					[x + size * 0.8, y - size * 0.2],
					[x + size * 0.9, y + size * 0.6],
				],
				"c",
			),
		);
	}
}

/** The ram's eye, shut in pain. */
function ramEye({ isHurt, thrust }: Moment): string[] {
	if (isHurt) return ["o.o", ".o.", "o.o"];
	return thrust < 0 ? ["ooo", "xxo"] : ["oo.", "xxo"];
}

/** The ram from the side, its head down to its knees when it runs. */
function drawRamSide(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust } = moment;
	let rush = Math.max(0, thrust);
	let gather = Math.max(0, -thrust);
	let back = 25 + sink;
	let head: Point = [41 + rush * 4 - gather * 4 - (isHurt ? 3 : 0), 24 + sink + rush * 6 - gather];
	let leg = (hip: number, stride: number, tones: string): void => {
		let foot = hip + stride * 3;
		let lifted = Math.max(0, stride) * 2;
		figure.draw(
			limb(
				[
					[hip, back + 6],
					[foot, 40 - lifted],
				],
				2.8,
				2,
				tones,
			),
			ball(foot + 0.5, 41 - lifted, 2.6, 1.7, "K"),
		);
	};
	let run = rush > 0 ? rush * 2 : step;
	leg(18, -run, "ss");
	leg(35, run - gather * 0.8, "ss");
	figure.draw(ball(17, back + 1, 8, 8, "bbc"), ball(26, back, 11, 9.5, "bbc"));
	let blocks = [
		[14, back - 5 - gather * 2, 5.5],
		[32, back - 6 - gather * 2, 6],
		[23, back - 8 - gather * 3, 7],
		[18, back + 2, 5],
		[29, back + 2, 5.5],
	] as const;
	figure.draw(...rocksOf(blocks));
	dressRocks(figure, blocks);
	leg(15, run, "sS");
	leg(31, -run - gather * 0.8, "sS");
	figure.head([head[0] - 5, head[1] + 4], () => {
		let [x, y] = head;
		figure.draw(
			ball(x, y, 5.6, 5.4, "sS"),
			limb(
				[
					[x + 1, y + 1],
					[x + 6, y + 5],
				],
				4,
				2.9,
				"sS",
			),
		);
		figure.draw(hornOf([x - 5, y + 0.5], 1, 6.4));
		figure.mark(
			pixels(["oo"], Math.round(x + 7), Math.round(y + 4)),
			pixels(ramEye(moment), Math.round(x + 2), Math.round(y - 1)),
		);
	});
}

/** The ram looking at whoever plays, or away from them. */
function drawRamFront(figure: Figure, moment: Moment): void {
	let { sink, step, thrust, view } = moment;
	let rush = Math.max(0, thrust);
	let gather = Math.max(0, -thrust);
	let isUp = view === "up";
	let back = 22 + sink;
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 2;
		figure.draw(
			limb(
				[
					[28 + side * 6, back + 8],
					[28 + side * (6.5 + rush * 2), 40 - lifted],
				],
				3,
				2.2,
				"sS",
			),
			ball(28 + side * (6.5 + rush * 2), 41 - lifted, 2.9, 1.7, "K"),
		);
	}
	let drawHead = (): void => {
		let y = isUp ? 13 + sink - rush * 4 + gather * 2 : 25 + sink + rush * 6 - gather * 3;
		figure.head([28, y + 5], () => {
			figure.draw(ball(28, y, 6.4, 6, "sS"));
			if (!isUp) {
				figure.draw(ball(28, y + 5, 4.2, 4, "sS"));
				let eye = ramEye(moment);
				figure.mark(
					pixels(["o..o"], 26, Math.round(y + 6)),
					pixels(eye, 30, Math.round(y - 1)),
					pixels(
						eye.map((row) => Array.from(row).reverse().join("")),
						23,
						Math.round(y - 1),
					),
				);
			}
			figure.draw(hornOf([18.5, y], -1, 6.2));
			figure.draw(hornOf([37.5, y], 1, 6.2));
		});
	};
	if (isUp) drawHead();
	figure.draw(ball(28, back + 1, 11.5, 11, "bbc"));
	let blocks = [
		[21, back - 5 - gather * 2, 5.5],
		[35, back - 5 - gather * 2, 5.5],
		[28, back - 8 - gather * 3, 6.5],
		...(isUp
			? ([
					[23, back + 4, 5.5],
					[33, back + 4, 5.5],
				] as const)
			: []),
	] as const;
	figure.draw(...rocksOf(blocks));
	dressRocks(figure, blocks);
	if (!isUp) drawHead();
	else figure.draw(ball(28 + step, back + 11, 2.4, 3, "ab"));
}

/** The quarry ram. */
export const quarryRam: CreatureDrawing = {
	width: 58,
	height: 46,
	feet: [28, 42],
	shadow: 1.6,
	rest: "back",
	draw: (moment) => {
		let figure = new Figure(58, 46);
		if (moment.view === "side") drawRamSide(figure, moment);
		else drawRamFront(figure, moment);
		return figure;
	},
	palettes: coatsOf({
		a: "#d0c8c0",
		b: "#948c90",
		c: "#5c5464",
		d: "#f8e0a8",
		e: "#d0a060",
		f: "#885838",
		F: "#805030",
		s: "#705860",
		S: "#483840",
		K: "#30262e",
		x: "#ff9838",
	}),
};
