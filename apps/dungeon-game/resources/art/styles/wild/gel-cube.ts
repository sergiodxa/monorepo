/**
 * The Jelly Cube: a block of clear jelly with no face, and in it what it swallowed long ago: a helmet, a
 * bone and a coin. They lag behind as it leans back, and tumble forward as it falls on somebody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf, momentOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its picture, the middle of it, and where it stands. */
const SIZE = { width: 60, height: 52 } as const;
const MIDDLE = 28;
const FEET = 42;

/** The corners of a block that leans: where its lid and its front are, and how far the lid is from the floor. */
interface Block {
	/** How wide it is at its foot and at its lid, from the middle. */
	foot: number;
	lid: number;
	/** How far across its lid is from its foot. */
	lean: number;
	/** The rows of the back of its lid, the front of its lid, and its foot. */
	back: number;
	front: number;
	floor: number;
	/** How far across its foot has moved. */
	at: number;
}

/** How a block stands at a moment: it stretches up and back, and falls long over the side it faces. */
function blockOf({ frame, isHurt, isTired, pose, sink, step, thrust, view }: Moment): Block {
	let gather = pose === "signal" ? -thrust : 0;
	let fall = Math.max(0, thrust);
	let isSide = view === "side";
	let shake = pose === "signal" ? (frame % 2) * 1.6 - 0.8 : 0;
	let tall = choose(29 - sink * 1.4 + gather * 4 - fall * 7, [isTired, 19 - sink], [isHurt, 26]);
	let wide = 15 + sink * 0.6 - gather * 1.6 + fall * (isSide ? 0 : 2.4) + (isTired ? 2 : 0);
	let lean = choose(isHurt ? 3 : 0, [isSide, fall * 12 - gather * 4 - (isHurt ? 4 : 0)]);
	let down = choose(0, [view === "down", fall * 7], [view === "up", fall * -3]);
	return {
		foot: wide,
		at: isSide ? fall * 7 : 0,
		lid: wide - 1.4,
		lean: lean + (isSide ? fall * 3 : 0) + step * 1.6 + shake,
		back: FEET - tall + down * 0.6,
		front: FEET - tall + 7.4 + fall + down * 0.6,
		floor: FEET + down,
	};
}

/** Where a side of it is at a row, from the slope between its lid and its foot. */
function edgeAt({ at, back, floor, foot, lean, lid }: Block, side: number, row: number): Point {
	let share = (row - back) / (floor - back);
	let across = lean + (at - lean) * share + side * (lid + (foot - lid) * share);
	return [MIDDLE + across, row];
}

/** The edge of the jelly around something inside of it, a pixel wider than the thing itself. */
function wrap(shapes: ReadonlyArray<Shape>, key: string): Shape {
	let holds = (x: number, y: number) => shapes.some((shape) => shape(x, y) !== null);
	let boxes = shapes.flatMap(({ box }) => (box ? [box] : []));
	let box = {
		left: Math.min(...boxes.map(({ left }) => left)) - 1,
		top: Math.min(...boxes.map(({ top }) => top)) - 1,
		right: Math.max(...boxes.map(({ right }) => right)) + 1,
		bottom: Math.max(...boxes.map(({ bottom }) => bottom)) + 1,
	};
	let edge = (x: number, y: number) =>
		holds(x, y) || holds(x - 1, y) || holds(x + 1, y) || holds(x, y - 1) || holds(x, y + 1)
			? key
			: null;
	return Object.assign(edge, { box });
}

/** Draws one thing it swallowed, with an edge of the color of what it floats in. */
function drawFind(figure: Figure, edge: string, ...shapes: ReadonlyArray<Shape>): void {
	figure.mark(wrap(shapes, edge), ...shapes);
}

/** The helmet it swallowed, that looks where it goes: from behind it is only its dome and its crest. */
function drawHelmet(figure: Figure, [x, y]: Point, edge: string, view: Moment["view"]): void {
	let crest = limb(
		[
			[x + 1, y - 6],
			[x - 5, y - 8],
		],
		2.2,
		1.6,
		"u",
	);
	let dome = ball(x, y, 6.6, 6.4, "mMn");
	let collar = limb(
		[
			[x - 4.6, y + 4.6],
			[x + 4.6, y + 4.6],
		],
		1.9,
		1.9,
		"M",
	);
	drawFind(figure, edge, crest, dome, collar);
	if (view === "up") return;
	let slit = view === "side" ? ["ooooo", "...oo", "...oo"] : ["ooooooo", "...o...", "...o..."];
	figure.mark(pixels(slit, Math.round(x + (view === "side" ? 1.6 : -3.5)), Math.round(y - 1)));
}

/** The bone it swallowed, and the coin. */
function drawBone(figure: Figure, [x, y]: Point, edge: string): void {
	let ends: Point[] = [
		[x - 4, y + 2],
		[x + 4, y - 2],
	];
	drawFind(
		figure,
		edge,
		limb(ends, 1.6, 1.6, "k"),
		...ends.flatMap(([endX, endY]) => [
			ball(endX - 0.8, endY - 1.2, 2, 1.9, "k"),
			ball(endX + 0.8, endY + 1.2, 2, 1.9, "k"),
		]),
	);
}

/** What is inside of it, floating by how the block leans. */
function drawInside(figure: Figure, block: Block, moment: Moment, edge: string): void {
	let { frame, thrust, view } = moment;
	let rise = Math.max(0, thrust);
	let { at, floor, front } = block;
	let lean = Math.max(block.lean, at);
	let tall = floor - front;
	let way = view === "up" ? -1 : 1;
	let float = (frame % 2) * 0.8;
	drawBone(figure, [MIDDLE - way * 6 + lean * 0.7, floor - 5.6 - rise], edge);
	drawHelmet(
		figure,
		[MIDDLE + way * 3 + lean * 0.8, Math.min(floor - 8.6, front + tall * 0.34 + float)],
		edge,
		view,
	);
	drawFind(figure, edge, ball(MIDDLE + way * 9 + lean * 0.8, floor - 5 - float, 3, 3.2, "yY"));
}

/** The jelly itself, in three flat tones: its lid, its front, and the side away from the light. */
function drawJelly(figure: Figure, block: Block): void {
	let { back, floor, front } = block;
	let edge = (side: number, row: number, inside = 0): Point => {
		let [x, y] = edgeAt(block, side, row);
		return [x - side * inside, y];
	};
	let whole = [
		edge(-1, back, 4),
		edge(1, back, 4),
		edge(1, back + 1.6, 1),
		edge(1, front),
		edge(1, floor - 3),
		edge(1, floor, 3),
		edge(-1, floor, 3),
		edge(-1, floor - 3),
		edge(-1, front),
		edge(-1, back + 1.6, 1),
	];
	let lid = [...whole.slice(0, 4), whole[8]!, whole[9]!];
	let shade = [
		edge(1, front),
		whole[4]!,
		whole[5]!,
		whole[6]!,
		edge(-1, floor - 2, 1),
		edge(1, floor - 3.4, 4),
		edge(1, front, 3),
	];
	figure.draw(flat(whole, "b"), flat(lid, "a"), flat(shade, "c"));
}

/** The one light on its front, over what it holds. */
function drawShine(figure: Figure, block: Block): void {
	let from = edgeAt(block, -1, block.front + 2.6);
	let to = edgeAt(block, -1, block.front + Math.min(9, (block.floor - block.front) * 0.5));
	figure.mark(
		limb(
			[
				[from[0] + 3.4, from[1]],
				[to[0] + 3.4, to[1]],
			],
			1.2,
			1.2,
			"w",
		),
	);
}

/** It on the floor: a puddle, with what it swallowed left on it. */
function drawFallen(figure: Figure, { view }: Moment): void {
	let way = view === "side" ? -1 : 1;
	figure.head([MIDDLE, FEET], () => {
		let puddle = (less: number, key: string): Shape[] => [
			ball(MIDDLE, FEET - 5 - less * 0.6, 19 - less, 6 - less, key),
			ball(MIDDLE - 13 * way, FEET - 3 - less * 0.6, 9 - less, 4 - less, key),
			ball(MIDDLE + 16 * way, FEET - 4 - less * 0.6, 8 - less, 4 - less, key),
		];
		figure.draw(...puddle(0, "c"), ...puddle(1, "b"));
		figure.mark(ball(MIDDLE - 9, FEET - 8.4, 5, 1.2, "a"));
		drawBone(figure, [MIDDLE - 11 * way, FEET - 5], "o");
		drawFind(figure, "o", ball(MIDDLE + 14 * way, FEET - 5, 3, 3.2, "yY"));
		drawHelmet(figure, [MIDDLE + 2 * way, FEET - 9], "o", view);
	});
}

/** Draws it in a moment. */
function drawCube(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	if (moment.pose === "fall" && moment.frame === 1) {
		drawFallen(figure, moment);
		return figure;
	}
	let block = blockOf(moment);
	figure.head([MIDDLE, FEET], () => {
		drawJelly(figure, block);
		drawInside(figure, block, moment, "c");
		drawShine(figure, block);
	});
	return figure;
}

/** Draws only what it swallowed, where it floats while the jelly is still, and a corner of it as the light finds it. */
export function drawSwallowed(frame: number, isLit: boolean): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	let moment = momentOf("idle", frame, "down");
	let block = blockOf(moment);
	drawInside(figure, block, moment, "o");
	if (!isLit) return figure;
	let corner: Point = [MIDDLE + block.lid - 1, block.front];
	return figure.mark(
		limb([[corner[0] - 6, corner[1]], corner], 0.6, 0.6, "a"),
		limb([corner, [corner[0], corner[1] + 6]], 0.6, 0.6, "a"),
		ball(...corner, 1.2, 1.2, "w"),
	);
}

/** Its colors: what it swallowed keeps its own in every coat. */
export const JELLY = {
	a: "#d4fff0",
	b: "#7cdccc",
	c: "#389c9c",
	d: "#f0f0ff",
	e: "#a8b8e0",
	f: "#6070a8",
	k: "#f4ecd4",
	m: "#dce0ec",
	M: "#9098ac",
	n: "#585c74",
	u: "#d84c58",
	y: "#ffe068",
	Y: "#b88028",
	w: "#ffffff",
	o: "#1d1626",
} as const;

/** The Jelly Cube. */
export const GEL_CUBE: StyleCreature = {
	head: 29,
	hint: "wild/gel-cube-hidden",
	drawing: {
		...SIZE,
		feet: [MIDDLE, FEET],
		shadow: 1.3,
		rest: null,
		draw: drawCube,
		palettes: coatsOf(JELLY),
	},
};
