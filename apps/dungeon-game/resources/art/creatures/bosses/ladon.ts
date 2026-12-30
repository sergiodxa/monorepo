/**
 * Ladon, the keeper of the golden apples: one heavy body on four legs, with a tree on its back and five long necks that
 * come out of its leaves. One head or another is always awake, so nobody has ever reached the fruit unseen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Figure, Point } from "../figure";
import type { LargeFigure } from "../large-figure";

import { HEAVY, ownCoatsOf } from "../creature";
import { ball, choose, flat, limb, shaped } from "../figure";

import {
	alongOf,
	canvasOf,
	effortOf,
	endOf,
	eyeOf,
	jawsOf,
	lengthOf,
	lineOf,
	platesOf,
	turned,
} from "./great";

const CANVAS = { width: 184, height: 154, feet: [76, 142], scale: 1.05 } as const;
const { figure, size } = canvasOf(CANVAS);

/** A place by how far it is from the feet: ahead of them, and over the floor. */
function at(across: number, up: number): Point {
	return [CANVAS.feet[0] + across, CANVAS.feet[1] - up];
}

/** A round mass of leaves, in clumps of light and shade. */
function drawLeaves(figure: LargeFigure, [x, y]: Point, wide: number): void {
	let clumps = [
		[-0.62, 0.2, 0.5],
		[0.6, 0.22, 0.5],
		[-0.3, -0.34, 0.54],
		[0.32, -0.32, 0.52],
		[0, 0.22, 0.58],
	] as const;
	figure.draw(
		...clumps.map(([across, down, size]) =>
			ball(x + across * wide, y + down * wide, size * wide, size * wide * 0.86, "ghG"),
		),
	);
}

/** An apple of gold, which shines once its keeper is angry. */
function drawApple(figure: LargeFigure, [x, y]: Point, { frame, phase }: Moment): void {
	if (phase > 0) figure.mark(ball(x, y, 6 + (frame % 2), 6 + (frame % 2), phase > 1 ? "Y" : "h"));
	figure.draw(ball(x, y, 4.2, 4, "yYz"));
	figure.mark(
		limb(
			[
				[x, y - 4],
				[x + 1.4, y - 6.4],
			],
			0.8,
			0.6,
			"q",
		),
		ball(x - 1.4, y - 1.4, 1.1, 1, "w"),
	);
}

/** One of its heads from the side: a short snout, a horn like a twig on each side and a beard of leaves. */
function drawHead(
	figure: LargeFigure,
	place: Point,
	moment: Moment,
	{ index, turn, way }: { index: number; turn: number; way: number },
): void {
	let isBiting = moment.thrust > 0 && index % 2 === 0;
	let own = moment.thrust > 0 && !isBiting ? { ...moment, thrust: 0 } : moment;
	let { gape, pitch } = jawsOf(own);
	let on = turned(place, pitch + turn, way);
	let wide = gape * 0.8;
	figure.draw(
		limb([on(-2, -5), on(-8, -11), on(-7, -18)], 2.2, 0.9, "qQ"),
		limb([on(-7, -11), on(-14, -13)], 1.6, 0.8, "qQ"),
		flat([on(-3, -4), on(-13, -5), on(-8, 1), on(-14, 7), on(-1, 7)], "h"),
	);
	figure.draw(
		limb([on(0, 4), on(8, 5 + wide * 0.6), on(16, 3 + wide)], 3.6, 2.4, "bc"),
		...(gape > 0
			? [flat([on(3, 2), on(17, 2), on(16, 3 + wide * 0.86), on(5, 5 + wide * 0.5)], "r")]
			: []),
	);
	figure.draw(ball(...on(0, 0), 7.6, 6.8, "abc"), limb([on(4, 0), on(15, 0.6)], 5, 3.6, "abc"));
	figure.mark(
		...[11, 15.4].map((ahead) =>
			flat([on(ahead - 1.2, 3.6), on(ahead + 1.2, 3.6), on(ahead, 7.4)], "w"),
		),
		ball(...on(17, -1), 1, 0.8, "o"),
		...eyeOf((along, down) => on(4.6 + along * 0.72, -1.6 + down * 0.72), own),
	);
	figure.draw(
		limb([on(1, -6), on(-3, -13), on(1, -19)], 2.2, 0.9, "qQ"),
		limb([on(-2, -12), on(-8, -16)], 1.5, 0.8, "qQ"),
	);
}

/** One of its heads from the front. */
function drawFacingHead(figure: LargeFigure, [x, y]: Point, moment: Moment, index: number): void {
	let isBiting = moment.thrust > 0 && index % 2 === 0;
	let own = moment.thrust > 0 && !isBiting ? { ...moment, thrust: 0 } : moment;
	let { gape } = jawsOf(own);
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 4, y - 4],
					[x + side * 14, y - 5],
					[x + side * 11, y + 1],
					[x + side * 14, y + 7],
					[x + side * 4, y + 6],
				],
				"h",
			),
			limb(
				[
					[x + side * 3, y - 5],
					[x + side * 7, y - 11],
					[x + side * 5, y - 18],
				],
				2.2,
				0.9,
				"qQ",
			),
			limb(
				[
					[x + side * 6.4, y - 11],
					[x + side * 12, y - 14],
				],
				1.5,
				0.8,
				"qQ",
			),
		);
	figure.draw(
		ball(x, y + 6 + gape * 0.5, 5.4, 2.6 + gape * 0.3, "bc"),
		...(gape > 0 ? [ball(x, y + 5 + gape * 0.46, 4, 1 + gape * 0.36, "r")] : []),
	);
	figure.draw(ball(x, y - 1, 8, 7, "abc"), ball(x, y + 4, 6, 4, "abc"));
	figure.mark(
		ball(x - 2, y + 3.4, 0.9, 0.8, "o"),
		ball(x + 2, y + 3.4, 0.9, 0.8, "o"),
		...[-1, 1].map((side) =>
			flat(
				[
					[x + side * 2, y + 6.6],
					[x + side * 4.6, y + 6],
					[x + side * 3.4, y + 10],
				],
				"w",
			),
		),
	);
	for (let side of [-1, 1])
		figure.mark(...eyeOf(turned([x + side * 4, y - 2], -12, -side), own, 0.66));
}

/** Where each head is and how it bends, for one way of looking at it. */
interface Neck {
	index: number;
	base: Point;
	bend: Point;
	head: Point;
	/** The side it looks to, and how far down it does. */
	way: number;
	turn: number;
}

/** A neck with its belly and small leaves down its back. */
function drawNeck(figure: LargeFigure, { base, bend, head, way }: Neck, tones: string): void {
	let line = lineOf([base, bend, head]);
	figure.draw(
		...alongOf(line, way, (on, share, long) =>
			share < 0.3 ? [] : [flat([on(-long * 0.36, 3), on(-long * 0.5, 9), on(long * 0.3, 3)], "h")],
		),
		...lengthOf(line, (share) => 7.4 - share * 2.6, tones),
		...platesOf(line, { aside: 2.6, thick: (share) => 3 - share, way }, ["d", "e"]),
	);
}

/** Its necks from the side, every one with its head where the body looks: two behind the tree and three before it. */
function necksOf(moment: Moment, put: Place2): Neck[] {
	let { frame, isTired } = moment;
	let { drawn, struck } = effortOf(moment);
	let sway = frame % 2 === 0 ? 1 : -1;
	let places = [
		{
			bend: [-34, 88],
			head: [-27, 105],
			turn: 0,
			far: [-24, 110],
			low: [
				[-40, 78],
				[-30, 91],
			],
		},
		{
			bend: [2, 92],
			head: [16, 114],
			turn: -4,
			far: [42, 100],
			low: [
				[2, 74],
				[16, 80],
			],
		},
		{ bend: [18, 78], head: [37, 91], turn: 2, far: [64, 64], low: null },
		{ bend: [40, 52], head: [51, 68], turn: 6, far: [58, 74], low: null },
		{ bend: [34, 34], head: [55, 43], turn: 10, far: [68, 34], low: null },
	] as const;
	return places.map(({ bend, far, head, low, turn }, index) => {
		if (isTired && low !== null)
			return {
				index,
				base: put(4, 40),
				bend: put(low[0][0], low[0][1]),
				head: put(low[1][0], low[1][1]),
				turn,
				way: 1,
			};
		let isBiting = struck > 0 && index % 2 === 0;
		let mix = (axis: 0 | 1): number =>
			head[axis] + (far[axis] - head[axis]) * (isBiting ? struck : 0);
		let across = mix(0) + sway * (index % 2 === 0 ? 1.4 : -1.4) - drawn * 9;
		let up = mix(1) * (isTired ? 0.42 : 1) + (isTired ? 8 : 0) + drawn * (index === 1 ? 0 : 5);
		return {
			index,
			base: put(4 + index * 3.4, 42 - index * 2.4),
			bend: put(bend[0] - drawn * 5 + (isBiting ? 8 : 0), bend[1] * (isTired ? 0.62 : 1)),
			head: put(across, up),
			turn,
			way: 1,
		};
	});
}

/** A place told from the middle of the feet. */
type Place2 = (across: number, up: number) => Point;

/** A leg like the foot of a tree, with roots for toes. */
function drawLeg(figure: LargeFigure, hip: Point, [x, y]: Point, tones: string): void {
	figure.draw(shaped([hip, [(hip[0] + x) / 2, (hip[1] + y) / 2], [x, y - 4]], [12, 8.4, 6], tones));
	figure.draw(
		...[-7, 0, 7].map((across) =>
			limb(
				[
					[x + across * 0.4, y - 5],
					[x + across, y - 1.6],
				],
				3.4,
				2.2,
				"qQ",
			),
		),
	);
}

/** Its tail, a branch with leaves and the last of the apples. */
function drawTail(figure: LargeFigure, places: ReadonlyArray<Point>, moment: Moment): void {
	let line = lineOf(places);
	let on = endOf(line);
	figure.draw(...lengthOf(line, (share) => 10 - share * 7, "abc"));
	drawLeaves(figure, on(2, 0), 11);
	drawApple(figure, on(3, 2), moment);
}

/** The tree on its back: a crown of leaves with its fruit. */
function drawTree(figure: LargeFigure, put: Place2, middle: number, moment: Moment): void {
	figure.draw(limb([put(middle + 4, 36), put(middle, 52), put(middle - 3, 62)], 7, 5, "qQ"));
	drawLeaves(figure, put(middle - 14, 58), 19);
	drawLeaves(figure, put(middle + 13, 56), 17);
	drawLeaves(figure, put(middle, 70), 20);
	for (let [across, up] of [
		[-20, 52],
		[-6, 64],
		[8, 74],
		[14, 53],
	] as const)
		drawApple(figure, put(middle + across, up), moment);
}

/** It from the side. */
function drawSide(figure: LargeFigure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { drawn, struck } = effortOf(moment);
	let low = sink + (isTired ? 4 : 0);
	let push = struck * 4 - drawn * 3 - (isHurt ? 3 : 0);
	let put: Place2 = (across, up) => at(across + push, up - low);
	drawTail(
		figure,
		[
			put(-32, 26),
			at(-48, 17),
			at(-59, 19),
			at(-63 - struck * 3, 32 - (isTired ? 18 : 0) + step * 2),
		],
		moment,
	);
	drawLeg(figure, put(-16, 22), at(-12 + step * 4, 3), "bc");
	drawLeg(figure, put(20, 24), at(26 - step * 4, 3), "bc");
	let necks = necksOf(moment, put);
	for (let neck of necks.slice(0, 2)) {
		drawNeck(figure, neck, "bc");
		figure.head(neck.bend, () => drawHead(figure, neck.head, moment, neck));
	}
	drawTree(figure, put, -20, moment);
	figure.draw(ball(...put(-18, 30), 23, 18, "abc"), ball(...put(8, 33), 22, 20, "abc"));
	figure.mark(
		...[-28, -14, 0].map((across) =>
			limb([put(across, 42), put(across - 5, 34), put(across - 3, 27)], 1, 0.7, "c"),
		),
		limb([put(-18, 15), put(2, 14), put(18, 18)], 3, 3, "d"),
	);
	drawLeg(figure, put(-25, 22), at(-27 - step * 4, 0), "abc");
	drawLeg(figure, put(12, 22), at(14 + step * 4, 0), "abc");
	for (let neck of necks.slice(2)) {
		drawNeck(figure, neck, "abc");
		figure.head(neck.bend, () => drawHead(figure, neck.head, moment, neck));
	}
}

/** It from the front or from behind: the necks open like a fan around the tree. */
function drawFacing(figure: LargeFigure, moment: Moment): void {
	let { frame, isTired, sink, step, view } = moment;
	let { drawn, struck } = effortOf(moment);
	let isBack = view === "up";
	let low = sink + (isTired ? 4 : 0);
	let put: Place2 = (across, up) => at(across, up - low);
	let sway = frame % 2 === 0 ? 1 : -1;
	let fan = [
		{ bend: [-36, 52], head: [-55, 60], far: [-46, 28] },
		{ bend: [-28, 82], head: [-36, 95], far: [-40, 98] },
		{ bend: [2, 60], head: [0, 72], far: [0, 34] },
		{ bend: [28, 82], head: [36, 95], far: [40, 98] },
		{ bend: [36, 52], head: [55, 60], far: [46, 28] },
	] as const;
	let necks = fan.map(({ bend, far, head }, index): Neck => {
		let isBiting = struck > 0 && index % 2 === 0;
		let ahead = isBack ? [head[0], head[1] + 14] : far;
		let goal = isBiting ? ahead : head;
		let fall = isTired ? 0.6 : 1;
		return {
			index,
			base: put((index - 2) * 7, 36),
			bend: put(bend[0], bend[1] * fall),
			head: put(
				goal[0]! * (1 - drawn * 0.1) + sway * (index % 2 === 0 ? 1.4 : -1.4),
				goal[1]! * fall + drawn * 6,
			),
			way: index < 2 ? -1 : 1,
			turn: 6,
		};
	});
	let drawOne = (neck: Neck, tones: string): void => {
		let isMiddle = neck.index === 2;
		if (isMiddle && isBack) {
			figure.draw(
				...lengthOf(lineOf([neck.base, neck.bend, neck.head]), (share) => 8 - share * 2.6, tones),
			);
			figure.head(neck.bend, () => figure.draw(ball(...neck.head, 8, 7.4, "abc")));
			return;
		}
		drawNeck(figure, neck, tones);
		figure.head(neck.bend, () => {
			if (isMiddle || (struck > 0 && neck.index % 2 === 0 && !isBack))
				drawFacingHead(figure, neck.head, moment, neck.index);
			else drawHead(figure, neck.head, moment, neck);
		});
	};
	if (!isBack)
		drawTail(figure, [put(14, 20), at(32, 10), at(48, 9), at(58, 18 + step * 2)], moment);
	for (let side of [-1, 1]) drawLeg(figure, put(side * 19, 20), at(side * 23, 6), "bc");
	if (isBack) for (let neck of necks) drawOne(neck, "bc");
	else for (let index of [1, 3]) drawOne(necks[index]!, "bc");
	if (!isBack) drawTree(figure, put, 0, moment);
	figure.draw(ball(...put(0, 28), 25, 19, "abc"), ball(...put(0, 36), 22, 15, "abc"));
	if (isBack) drawTree(figure, put, 0, moment);
	else
		figure.mark(
			...[14, 20, 26].map((up) =>
				limb([put(-10 + (26 - up) * 0.3, up), put(10 - (26 - up) * 0.3, up)], 2.6, 2.6, "d"),
			),
		);
	for (let side of [-1, 1])
		drawLeg(
			figure,
			put(side * 15, 20),
			at(side * 16, Math.max(0, step * side) * 3 - 0.4),
			side < 0 ? "abc" : "bc",
		);
	if (isBack)
		drawTail(
			figure,
			[put(0, 26), put(5 + step, 14), at(20 + step * 2, 5), at(34 + struck * 4, 12 + drawn * 4)],
			moment,
		);
	else for (let index of [0, 4, 2]) drawOne(necks[index]!, "abc");
}

/** It on the floor: its heads asleep around the tree, which goes on standing. */
function drawFallen(figure: LargeFigure, moment: Moment): void {
	let still: Moment = { ...moment, isHurt: false, isTired: true, phase: 0, thrust: 0 };
	let put: Place2 = (across, up) => at(across, up - 14);
	drawTail(figure, [at(-32, 12), at(-46, 8), at(-56, 7), at(-60, 9)], still);
	drawTree(figure, put, -18, still);
	figure.draw(ball(...at(-16, 15), 25, 15, "abc"), ball(...at(8, 16), 20, 15, "abc"));
	let laid: { bend: Point; head: Point }[] = [
		{ bend: [8, 44], head: [20, 52] },
		{ bend: [24, 32], head: [40, 36] },
		{ bend: [36, 24], head: [58, 20] },
		{ bend: [28, 12], head: [52, 3] },
		{ bend: [8, 6], head: [22, 2] },
	];
	for (let [index, { bend, head }] of laid.entries()) {
		let neck: Neck = {
			index,
			base: at(6, 18),
			bend: at(...bend),
			head: at(...head),
			way: 1,
			turn: 0,
		};
		drawNeck(figure, neck, index < 2 ? "bc" : "abc");
		figure.head(neck.bend, () => drawHead(figure, neck.head, still, neck));
	}
}

/** Draws it in a moment. */
function drawLadon(moment: Moment): Figure {
	let own = figure();
	let isDown = moment.pose === "fall" && moment.frame === 1;
	let draw = isDown ? drawFallen : choose(drawFacing, [moment.view === "side", drawSide]);
	draw(own, moment);
	return own;
}

/** The drawing of Ladon. */
export const ladon: CreatureDrawing = {
	...size,
	shadow: 4.8,
	rest: null,
	extras: HEAVY,
	draw: drawLadon,
	palettes: ownCoatsOf({
		a: "#8cb860",
		b: "#4c7c48",
		c: "#264838",
		d: "#ece0a8",
		e: "#b89c60",
		f: "#7c6840",
		g: "#a8e05c",
		h: "#58a844",
		G: "#2c6838",
		q: "#a87848",
		Q: "#684838",
		r: "#7c2840",
		w: "#ffffff",
		x: "#ffb838",
		y: "#fff0a0",
		Y: "#ffc83c",
		z: "#c07820",
	}),
};
