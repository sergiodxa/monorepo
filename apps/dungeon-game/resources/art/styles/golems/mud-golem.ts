/**
 * The Mud Golem: a heap that sags and drips over the trail it moves on, with a head sunk in it, one arm far bigger than
 * the other and reeds of the bank it rose from. Fire bakes it: then it is pale, dry and full of cracks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** Mud that hangs from a place and ends in a drop. */
function drip([x, y]: Point, long: number): Shape[] {
	return [
		limb(
			[
				[x, y - 1],
				[x, y + long],
			],
			1.5,
			0.8,
			"bc",
		),
		ball(x, y + long, 1.3, 1.5, "bc"),
	];
}

/** Where a hand is from its shoulder, outwards and down. The big one is what strikes. */
function handOf({ isHurt, isTired, step, thrust, view }: Moment, isBig: boolean): Point {
	let isSide = view === "side";
	if (!isBig)
		return choose<Point>(
			isSide ? [4 + step * 2, 9] : [4, 9 + step],
			[isHurt, [7, 3]],
			[isTired, [3, 11]],
			[thrust < 0, [6, 6]],
			[thrust > 0, isSide ? [-3, 8] : [7, 5]],
		);
	if (isHurt) return isSide ? [-3, 9] : [9, 5];
	if (isTired) return isSide ? [5, 14] : [4, 14];
	if (thrust < 0) return isSide ? [-3 + thrust * 3, -8 + thrust * 8] : [5, -8 + thrust * 8];
	if (thrust === 0) return isSide ? [3 - step * 3, 12] : [5, 12 - step];
	let isLanded = thrust === 1;
	if (isSide) return isLanded ? [18, 12] : [15, -3];
	if (view === "up") return isLanded ? [-4, -17] : [4, -12];
	return isLanded ? [-4, 17] : [4, 5];
}

/** The middle of a plate of dry clay, moved off its place in the grid so no two plates are alike. */
function plateAt(column: number, row: number): Point {
	let turn = column * 2.4 + row * 4.1;
	return [
		(column + (row % 2) * 0.5) * 7 + Math.cos(turn) * 2,
		row * 5.4 + Math.sin(turn * 1.7) * 1.6,
	];
}

/** The cracks of dry clay over some shapes: the lines between plates that shrank away from each other. */
function cracks([x, y]: Point, shapes: ReadonlyArray<Shape>): Shape[] {
	return shapes.map((shape): Shape => {
		let crack: Shape = (across, down) => {
			if (shape(across, down) === null) return null;
			let [column, row] = [Math.round((across - x) / 7), Math.round((down - y) / 5.4)];
			let [first, second] = [Infinity, Infinity];
			for (let index = 0; index < 9; index++) {
				let [px, py] = plateAt(column + (index % 3) - 1, row + Math.floor(index / 3) - 1);
				let far = Math.hypot(across - x - px, (down - y - py) * 1.2);
				if (far < first) [first, second] = [far, first];
				else if (far < second) second = far;
			}
			return second - first < 0.9 ? "k" : null;
		};
		if (shape.box) crack.box = shape.box;
		return crack;
	});
}

/** Draws clay as it is in a moment: with its drips while it is wet, or cracked all over once it is baked. */
function drawClay(
	figure: Figure,
	at: Point,
	{ phase }: Moment,
	{ body, drips }: { body: ReadonlyArray<Shape>; drips: ReadonlyArray<Shape> },
): void {
	if (phase === 0) {
		figure.draw(...drips, ...body);
		return;
	}
	figure.draw(...body);
	figure.mark(...cracks(at, body));
}

/** The big arm: a slab of mud that widens into a paddle of thick fingers. */
function drawBigArm(figure: Figure, from: Point, way: number, moment: Moment): void {
	let [across, down] = handOf(moment, true);
	let hand: Point = [from[0] + across * way, from[1] + down];
	let elbow: Point = [(from[0] + hand[0]) / 2 + way * 2, (from[1] + hand[1]) / 2];
	let isUp = down < 0;
	let fingers = [-4, 0, 4].map((at) =>
		ball(hand[0] + at, hand[1] + (isUp ? -4 : 4) + Math.abs(at) * 0.2, 2.6, 3, "abc"),
	);
	drawClay(figure, hand, moment, {
		body: [
			shaped([from, elbow, hand], [5, 4, 5.4], "abc"),
			...fingers,
			ball(hand[0], hand[1], 6.8, 5.4, "abc"),
		],
		drips: [
			...drip([hand[0] - 5.6, hand[1] + 2], isUp ? 5 + moment.frame * 3 : 5),
			...drip([hand[0] + 5.6, hand[1] + 2], isUp ? 9 - moment.frame * 2 : 4),
			...(isUp ? drip([elbow[0] + way * 4, elbow[1] + 2], 5) : []),
		],
	});
}

/** The other arm, thin and short, which never grew. */
function drawSmallArm(figure: Figure, from: Point, way: number, moment: Moment): void {
	let [across, down] = handOf(moment, false);
	let hand: Point = [from[0] + across * way, from[1] + down];
	let elbow: Point = [(from[0] + hand[0]) / 2 + way * 1.6, (from[1] + hand[1]) / 2 - 1];
	drawClay(figure, [hand[0] + 2, hand[1] + 1], moment, {
		body: [
			shaped([from, elbow, hand], [3.4, 2, 2.6], "abc"),
			ball(hand[0], hand[1], 3, 2.7, "abc"),
		],
		drips: drip([hand[0], hand[1] + 1], 3 + (moment.frame % 2)),
	});
}

/** Reeds and a broad leaf that still grow from its back. */
function drawReeds(figure: Figure, [x, y]: Point, { frame, step, thrust }: Moment): void {
	let sway = (frame % 2 === 0 ? 0 : 0.8) + step - thrust * 1.5;
	for (let [at, tall, lean] of [
		[-2, 11, -2.6],
		[2, 14, 1],
	] as const) {
		let tip: Point = [x + at + lean + sway, y - tall];
		figure.draw(
			limb([[x + at, y], tip], 0.8, 0.7, "g"),
			limb([tip, [tip[0] + lean * 0.2, tip[1] + 4.4]], 1.4, 1.4, "tT"),
		);
	}
	figure.draw(
		flat(
			[
				[x + 2, y],
				[x + 6, y - 7],
				[x + 11 + sway, y - 6],
				[x + 7, y - 1],
			],
			"g",
		),
	);
	figure.mark(
		limb(
			[
				[x + 3, y - 1],
				[x + 9 + sway * 0.7, y - 5.4],
			],
			0.5,
			0.5,
			"G",
		),
	);
}

/** What it moves on: wet mud that spreads and stays behind, or the dry clods it broke into. */
function drawTrail(figure: Figure, [x, floor]: Point, { frame, phase, step, view }: Moment): void {
	let isSide = view === "side";
	let wide = 15 + (frame % 2);
	if (phase === 0) {
		if (isSide)
			figure.draw(
				ball(x - 17 - step, floor - 0.6, 3, 1.4, "bc"),
				limb(
					[
						[x - 13, floor - 0.8],
						[x, floor - 2],
					],
					1.4,
					3,
					"bc",
				),
			);
		if (view === "up") figure.draw(ball(x - 3 + step, floor + 2.6, 5, 1.6, "bc"));
		figure.draw(ball(x, floor - 1.6, wide, 3.6, "bbc"), ball(x + step * 4, floor - 3, 11, 4, "bc"));
		return;
	}
	for (let [at, size] of [
		[-10, 4.4],
		[10, 4.4],
		[-3, 5.6],
		[5, 5],
	] as const)
		figure.draw(
			flat(
				[
					[x + at - size, floor + 1],
					[x + at - size * 0.8, floor - 4 + step * Math.sign(at)],
					[x + at + size * 0.5, floor - 5],
					[x + at + size, floor + 1],
				],
				at < 0 ? "b" : "c",
			),
		);
}

/** The heap: lumps that slide over each other down to the floor, with stones in them. */
function drawHeap(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, step, view } = moment;
	let half = view === "side" ? 0.84 : 1;
	drawClay(figure, [x, y], moment, {
		body: [
			ball(x, y + 12, 16 * half, 4.6, "bbc"),
			ball(x + step, y + 8, 13.6 * half, 6.4, "abc"),
			ball(x + 3 * half, y + 1, 11 * half, 8, "abc"),
			ball(x - 3 * half, y - 3, 10.4 * half, 7, "abc"),
		],
		drips: [],
	});
	if (moment.phase > 0) return;
	figure.draw(
		...drip([x - 9 * half, y + 2], 5 + (frame % 2)),
		...drip([x + 9 * half, y + 5], 4 - (frame % 2)),
	);
	figure.mark(
		...drip([x + 1, y + 1], 3 + (frame % 2)),
		ball(x + 5 * half, y + 3, 2, 1.5, "n"),
		ball(x - 5 * half, y + 9, 1.8, 1.3, "n"),
		pixels(["aaa", "a.."], x - 9 * half, Math.round(y - 5)),
	);
}

/** The mound of its head, whose drips hang over its cheeks; baked, a piece of its top is gone. */
function drawMound(figure: Figure, [x, y]: Point, moment: Moment): void {
	let ends = moment.view === "up" ? [-3, 3] : [-6, 6];
	let isWet = moment.phase === 0;
	let top = isWet
		? ball(x + 1, y - 1.6, 6, 4.6, "abc")
		: flat(
				[
					[x - 6.4, y],
					[x - 5, y - 5.6],
					[x - 1, y - 6.4],
					[x + 1, y - 4],
					[x + 5, y - 4.6],
					[x + 6.4, y],
				],
				"b",
			);
	drawClay(figure, [x + 3, y - 4], moment, {
		body: [ball(x, y + 1.6, 8.4, 4.6, "abc"), top],
		drips: [],
	});
	if (isWet)
		figure.draw(
			...ends.flatMap((at, index) => drip([x + at, y + 3], 2 + ((moment.frame + index) % 2) * 1.4)),
		);
}

/** Its head: hardly a lump, with hollow eyes that a light looks out of and a mouth that slides to one side. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { thrust, view } = moment;
	let isSide = view === "side";
	let front = isSide ? 1 : 0;
	drawMound(figure, [x, y], moment);
	if (view === "up") return;
	drawEyes(figure, [x + front, y - 2], moment, [".oo", "ooo", "oxo"], 1);
	let mouth = thrust === 0 ? ["oo....", ".ooooo"] : [".oooo.", "oooooo", ".oooo."];
	figure.mark(pixels(mouth, Math.round(x - 3 + front * 2), Math.round(y + 2.4)));
}

/** Draws it in a moment. */
function drawMudGolem(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(60, 50);
	let isSide = view === "side";
	let lean = isSide ? choose(thrust * 3, [isHurt, -3]) : 0;
	let [x, y] = [30 + lean, 29 + sink * 0.8 + (thrust > 0 && view === "down" ? 2 : 0)];
	let way = view === "down" ? -1 : 1;
	let big: Point = [x + (isSide ? 0 : way * 10), y - 3];
	let small: Point = [x + (isSide ? 3 : way * -10), y - 1];
	let isAway = view === "up" && thrust > 0;
	drawTrail(figure, [30, 44], moment);
	if (view !== "up") drawReeds(figure, [x + (isSide ? -8 : 7), y - 6], moment);
	if (isAway) drawBigArm(figure, big, way, moment);
	if (isSide) drawSmallArm(figure, small, 1, moment);
	drawHeap(figure, [x, y], moment);
	if (!isSide) drawSmallArm(figure, small, -way, moment);
	let head: Point = [x + (isSide ? 5 : way * -1), y - 11 + (isTired ? 3 : 0)];
	figure.head([head[0], head[1] + 5], () => drawHead(figure, head, moment));
	if (view === "up") drawReeds(figure, [x - 8, y + 1], moment);
	if (!isAway) drawBigArm(figure, big, way, moment);
	return figure;
}

/** Its colors while it is wet. */
const WET = coatsOf(
	{
		a: "#a88458",
		b: "#74553c",
		c: "#463229",
		g: "#8cb850",
		G: "#4c7838",
		t: "#c08048",
		T: "#744028",
		n: "#a8a090",
		k: "#2c1c1c",
		x: "#e8f080",
	},
	{ strong: { n: "#c0c8d8" } },
);

/** Its colors once fire has baked it: the clay turns pale and what grew on it dries up. */
const BAKED = coatsOf(
	{
		a: "#f4b48c",
		b: "#d08458",
		c: "#a05c44",
		g: "#d8c078",
		G: "#987840",
		t: "#b08058",
		T: "#6c4838",
		n: "#e8c8a8",
		k: "#6c3430",
		x: "#fff0a0",
	},
	{
		strong: { a: "#dce4f4", b: "#a0acc8", c: "#68749c", k: "#303858" },
		rare: { a: "#f8fff8", b: "#b8f0e0", c: "#70b8b8", k: "#286878" },
		"rare-strong": { a: "#fff0ff", b: "#dcb8f4", c: "#a078cc", k: "#583088" },
	},
);

/** The Mud Golem. */
export const MUD_GOLEM: StyleCreature = {
	head: 34,
	phases: 2,
	drawing: {
		width: 60,
		height: 50,
		feet: [30, 43],
		shadow: 1.8,
		rest: "flat",
		draw: drawMudGolem,
		palettes: WET,
		paletteFor: ({ phase = 0 }, coat) => (phase > 0 ? BAKED : WET)[coat],
	},
};
