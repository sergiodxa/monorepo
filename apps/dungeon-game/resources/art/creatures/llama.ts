/**
 * The llama of the night sky: a round fleece as dark as the night with stars that twinkle in it, a long neck, ears
 * like bananas with a tassel on each, a woven blanket on its back, and a very serious face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { coatsOf } from "./creature";
import { ball, curve, Figure, limb, pixels } from "./figure";

/** The colors of the night, of its stars, and of the wool it wears. */
const NIGHT = {
	a: "#3e4aa6",
	b: "#1e266c",
	c: "#121440",
	m: "#c4ccf8",
	M: "#8c98dc",
	w: "#ffffff",
	y: "#ffe07c",
	x: "#80fff0",
	r: "#f05c7c",
	R: "#a82c58",
	t: "#38d8d0",
	n: "#181038",
	p: "#f090b0",
};

/** The stars of a fleece, by their place around the middle of the body and what they look like. */
const STARS: Readonly<Record<"side" | "front", ReadonlyArray<{ at: Point; grid: string[] }>>> = {
	side: [
		{ at: [-9, 1], grid: [".w.", "wyw", ".w."] },
		{ at: [-1, 2], grid: ["w"] },
		{ at: [2, 5], grid: [".x.", "xwx", ".x."] },
		{ at: [-4, 5], grid: ["y"] },
		{ at: [7, -4], grid: [".w.", "wyw", ".w."] },
		{ at: [10, 0], grid: ["w"] },
		{ at: [9, -9], grid: ["x"] },
		{ at: [-6, 8], grid: ["w"] },
	],
	front: [
		{ at: [-7, 0], grid: [".w.", "wyw", ".w."] },
		{ at: [6, 3], grid: [".x.", "xwx", ".x."] },
		{ at: [0, -4], grid: ["w"] },
		{ at: [1, 1], grid: [".w.", "wyw", ".w."] },
		{ at: [-3, 5], grid: ["w"] },
		{ at: [6, -4], grid: ["y"] },
	],
};

/** Puts stars on a body, one of which is out in every other frame. */
function drawStars(figure: Figure, [x, y]: Point, { frame, view }: Moment): void {
	for (let [index, { at, grid }] of STARS[view === "side" ? "side" : "front"].entries()) {
		let isDim = (index + frame) % 3 === 0;
		let left = Math.round(x + at[0]) - (isDim ? 0 : (grid.length - 1) / 2);
		let top = Math.round(y + at[1]) - (isDim ? 0 : (grid.length - 1) / 2);
		figure.mark(pixels(isDim ? ["m"] : grid, left, top));
	}
}

/** The curls that make a fleece uneven. */
function fleece([x, y]: Point, wide: number, tall: number): Shape[] {
	let curls = [-0.86, -0.46, 0, 0.46, 0.86];
	return [
		ball(x, y, wide, tall, "abc"),
		...curls.map((share) =>
			ball(
				x + wide * share * 0.86,
				y - tall * 0.62 * Math.sqrt(1 - share * share * 0.7),
				3.6,
				3.4,
				"ab",
			),
		),
		...curls.map((share) =>
			ball(
				x + wide * share * 0.8,
				y + tall * 0.6 * Math.sqrt(1 - share * share * 0.6),
				3.4,
				3,
				"bc",
			),
		),
	];
}

/** A short leg with a trouser of wool and a hoof of gold. */
function drawLeg(figure: Figure, from: Point, foot: Point): void {
	figure.draw(limb([from, foot], 2.7, 1.7, "bc"), ball(foot[0] + 0.3, foot[1] + 1, 2.1, 1.5, "yy"));
}

/** An ear like a banana, with a tassel at its tip. */
function drawEar(figure: Figure, [x, y]: Point, side: number, droops: number): void {
	let tip: Point = [x + side * (3.4 + droops * 2), y - 7.4 + droops * 5];
	figure.draw(
		limb(
			curve([
				[x, y],
				[x + side * 2.6, y - 4 + droops * 2],
				[tip[0] - side * 0.6, tip[1]],
			]),
			2,
			1,
			"ab",
		),
		ball(tip[0], tip[1] - 0.4, 1.5, 1.7, "rR"),
	);
	figure.mark(
		limb(
			[
				[x + side * 0.7, y - 1],
				[x + side * 2.3, y - 4 + droops * 2],
			],
			0.7,
			0.5,
			"p",
		),
	);
}

/** The head from any side: a tuft over the eyes, a pale muzzle that puffs before it spits, and heavy lids. */
function drawLlamaHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let puffs = Math.max(0, -thrust);
	let spits = Math.max(0, thrust);
	let droops = isTired || isHurt ? 0.9 : puffs * 0.7;
	let eye = isHurt || isTired ? ["nnn"] : ["MMM", "wnn", "wnn"];
	let right = isHurt || isTired ? ["nnn"] : ["MMM", "nnw", "nnw"];
	figure.head([x, y + 3], () => {
		if (view === "side") {
			drawEar(figure, [x - 2.6, y - 2.6], -0.6, droops);
			figure.draw(ball(x, y, 4.8, 4.8, "abc"));
			figure.draw(
				limb(
					[
						[x + 2, y + 1.4],
						[x + 6.4 + spits * 1.4, y + 1.8],
					],
					3 + puffs * 1.5,
					2.5 + puffs * 1.3,
					"mM",
				),
			);
			drawEar(figure, [x + 0.6, y - 3], 0.5, droops);
			figure.draw(ball(x + 1.4, y - 4, 2.7, 2.1, "ab"));
			figure.mark(pixels(["nn"], Math.round(x + 7 + spits), Math.round(y)));
			if (spits > 0)
				figure.mark(pixels(["nn", "nn"], Math.round(x + 7 + spits), Math.round(y + 2)));
			else figure.mark(pixels(["nnn", "w.."], Math.round(x + 5), Math.round(y + 3)));
			figure.mark(pixels(eye, Math.round(x + 1), Math.round(y - 2)));
			return;
		}
		for (let side of [-1, 1]) drawEar(figure, [x + side * 2.8, y - 2.8], side, droops);
		figure.draw(ball(x, y, 5, 4.9, "abc"));
		if (view === "up") {
			figure.draw(ball(x, y - 3.4, 3.2, 2.2, "ab"));
			return;
		}
		figure.draw(ball(x, y + 2.8, 3.8 + puffs * 1.6, 2.9 + puffs * 0.9, "mM"));
		figure.draw(ball(x, y - 4, 3.2, 2.1, "ab"));
		figure.mark(pixels(["n.n"], Math.round(x - 1), Math.round(y + 1)));
		if (spits > 0) figure.mark(ball(x + 0.5, y + 4, 1.7, 1.5, "n"));
		else figure.mark(pixels(["nnn", ".w."], Math.round(x - 1), Math.round(y + 4)));
		figure.mark(pixels(eye, Math.round(x - 5), Math.round(y - 2)));
		figure.mark(pixels(right, Math.round(x + 3), Math.round(y - 2)));
	});
}

/** A woven blanket over the back, with its stripes and its fringe. */
function drawBlanket(figure: Figure, [x, y]: Point, wide: number): void {
	let stripe = (down: number, key: string, width: number): Shape =>
		limb(
			curve([
				[x - wide, y + down + 1.4],
				[x, y + down],
				[x + wide, y + down + 1.4],
			]),
			width,
			width,
			key,
		);
	figure.draw(stripe(0, "r", 1.7), stripe(2.4, "r", 1.7), stripe(5, "R", 1.6));
	figure.mark(stripe(1.2, "y", 0.6), stripe(3.7, "t", 0.7));
	for (let step = -2; step <= 2; step++) {
		let across = (step / 2) * wide * 0.9;
		figure.mark(ball(x + across, y + 7.4 + Math.abs(step) * 0.3, 0.7, 1, "y"));
	}
}

/** The llama from the side: it draws its neck back and throws it ahead to spit. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let gathers = Math.max(0, -thrust);
	let spits = Math.max(0, thrust);
	let y = 34 + sink;
	let x = 25;
	for (let [hip, way] of [
		[-6.8, -1],
		[6.4, 1],
	] as const)
		drawLeg(figure, [x + hip + 1.6, y + 4], [x + hip + 1.8 + step * way * 4, 48]);
	figure.draw(ball(x - 12.4, y - 4 - Math.abs(step) * 1.2, 3, 3.4, "ab"));
	figure.draw(...fleece([x, y], 11.6, 7.8));
	for (let [hip, way] of [
		[-6.8, 1],
		[6.4, -1],
	] as const)
		drawLeg(figure, [x + hip, y + 4.6], [x + hip + step * way * 4, 49 - Math.max(0, step * way)]);
	drawBlanket(figure, [x - 1.6, y - 7.6], 4.8);
	let head: Point = [
		x + 11.5 - gathers * 4 + spits * 5 - (isHurt ? 2 : 0),
		y - 19.5 + gathers * 1.5 + spits * 3.4 + (isTired ? 6 : 0),
	];
	figure.draw(
		limb(
			curve([
				[x + 7, y - 2],
				[x + 9.6 - gathers * 1.4 + spits * 1.4, y - 9],
				[head[0] - 0.6, head[1] + 2],
			]),
			4.6,
			3.5,
			"abc",
		),
	);
	let neck: Point = [(x + 9.6 + head[0]) / 2, (y - 9 + head[1]) / 2 + 2];
	figure.mark(pixels(["w"], Math.round(neck[0]), Math.round(neck[1] - 3)));
	figure.draw(
		limb(
			[
				[neck[0] - 3.8, neck[1] + 1.6],
				[neck[0] + 3.6, neck[1] + 3.4],
			],
			1.2,
			1.2,
			"rR",
		),
		ball(neck[0] + 3, neck[1] + 5.4, 1.4, 1.6, "yy"),
	);
	drawStars(figure, [x, y], moment);
	drawLlamaHead(figure, head, moment);
}

/** The llama from the front or from behind. */
function drawFront(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust, view } = moment;
	let isUp = view === "up";
	let gathers = Math.max(0, -thrust);
	let spits = Math.max(0, thrust);
	let y = 35 + sink;
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 3;
		drawLeg(figure, [28 + side * 4.4, y + 3], [28 + side * 4.8, 49 - lifted]);
	}
	let head: Point = [28, y - 19 - gathers * 1.4 + spits * (isUp ? -1 : 4) + (isTired ? 6 : 0)];
	let neck = limb(
		[
			[28, y - 3],
			[28, head[1] + 2],
		],
		4.8,
		3.8,
		"abc",
	);
	let collar = () => {
		let high = head[1] + 8;
		figure.draw(
			limb(
				curve([
					[24, high],
					[28, high + 1.8],
					[32, high],
				]),
				1.2,
				1.2,
				"rR",
			),
			ball(28, high + 3.6, 1.5, 1.7, "yy"),
		);
	};
	if (isUp) {
		figure.draw(neck);
		drawLlamaHead(figure, head, moment);
		figure.draw(...fleece([28, y], 8.6, 8));
		drawStars(figure, [28, y + 2], moment);
		drawBlanket(figure, [28, y - 8], 5.4);
		figure.draw(ball(28 + step, y + 1.4, 2.7, 3.4, "ab"));
		return;
	}
	figure.draw(...fleece([28, y], 8.6, 7.8));
	figure.draw(neck);
	drawStars(figure, [28, y], moment);
	collar();
	drawLlamaHead(figure, head, moment);
}

/** The llama of the night sky. */
export const celestialLlama: CreatureDrawing = {
	width: 58,
	height: 58,
	feet: [28, 51],
	shadow: 1.15,
	rest: "flat",
	draw: (moment) => {
		let figure = new Figure(58, 58);
		if (moment.view === "side") drawSide(figure, moment);
		else drawFront(figure, moment);
		return figure;
	},
	palettes: coatsOf(NIGHT, { strong: NIGHT, rare: NIGHT, "rare-strong": NIGHT }),
};
