/**
 * The Dragon: as large as the lords of the deep, four legs under it and two wings over its back, in five colors with
 * parts of their own. It draws its long neck back to breathe in, and stretches all of it to let the breath out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DragonColor } from "~/app/services/game/styles/dragons/colors";

import type { Moment } from "../../creatures/creature";
import type { Box, Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import {
	ball,
	choose,
	curve,
	Figure,
	flat,
	limb,
	shaped,
	GIANT,
	marginOf,
	paint,
} from "../../creatures/figure";

import type { Breed, Place } from "./breeds";

import { BREEDS } from "./breeds";

/** The measures its parts are written in, the place of its feet in them, and how many pixels one of them takes. */
const FRAME = { width: 128, height: 114 } as const;
const FLOOR: Point = [60, 106];
const SCALE = 1.4;

/** The size of its picture and the place of its feet, in pixels. */
const SIZE = {
	width: Math.ceil(FRAME.width * SCALE),
	height: Math.ceil(FRAME.height * SCALE),
} as const;
const FEET: Point = [Math.round(FLOOR[0] * SCALE), Math.round(FLOOR[1] * SCALE)];

/** Shapes painted together, the key of their outline, and the neck they grow from as part of the head. */
interface Piece {
	shapes: ReadonlyArray<Shape>;
	edge: string | null;
	neck: Point | null;
}

/** The space that holds every one of some shapes, in measures. */
function boxOf(shapes: ReadonlyArray<Shape>): Box {
	let boxes = shapes.flatMap(({ box }) => box ?? []);
	return {
		left: Math.min(...boxes.map(({ left }) => left)),
		top: Math.min(...boxes.map(({ top }) => top)),
		right: Math.max(...boxes.map(({ right }) => right)),
		bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
	};
}

/**
 * A figure that takes its shapes in measures and paints them large. Each piece is painted in a window as small as itself,
 * which is what keeps something of this size quick to draw.
 */
class LargeFigure extends Figure {
	#pieces: Piece[] = [];
	#neck: Point | null = null;
	/** The parts that change with its color. */
	readonly breed: Breed;

	/** Starts empty, for a dragon of one color. */
	constructor(breed: Breed) {
		super(SIZE.width, SIZE.height);
		this.breed = breed;
	}

	/** Draws shapes as one piece with an outline. */
	override draw(...shapes: ReadonlyArray<Shape>): this {
		this.#pieces.push({ shapes, edge: "o", neck: this.#neck });
		return this;
	}

	/** Draws shapes that lie on a surface. */
	override mark(...shapes: ReadonlyArray<Shape>): this {
		this.#pieces.push({ shapes, edge: null, neck: this.#neck });
		return this;
	}

	/** Takes what is drawn inside as the head, which grows from its neck. */
	override head(neck: Point, draw: () => void): this {
		this.#neck = neck;
		draw();
		this.#neck = null;
		return this;
	}

	/** The whole drawing with its margin. */
	override grid(isGiant = false): string[] {
		let margin = marginOf(isGiant);
		let keys = Array.from({ length: this.height + margin * 2 }, () =>
			Array.from({ length: this.width + margin * 2 }, () => "."),
		);
		for (let piece of this.#pieces) paintPiece(keys, piece, margin, isGiant);
		return keys.map((row) => row.join(""));
	}
}

/** Paints a piece over the rows of a picture, through a window that leaves one pixel around it for its outline. */
function paintPiece(
	keys: string[][],
	{ edge, neck, shapes }: Piece,
	margin: number,
	isGiant: boolean,
): void {
	let size = SCALE * (isGiant && neck !== null ? GIANT : 1);
	let [neckX, neckY] = neck ?? [0, 0];
	let [startX, startY] = [margin + neckX * (SCALE - size), margin + neckY * (SCALE - size)];
	let box = boxOf(shapes);
	let left = Math.max(0, Math.floor(startX + box.left * size) - 1);
	let top = Math.max(0, Math.floor(startY + box.top * size) - 1);
	let right = Math.min(keys[0]!.length, Math.ceil(startX + box.right * size) + 1);
	let bottom = Math.min(keys.length, Math.ceil(startY + box.bottom * size) + 1);
	if (right <= left || bottom <= top) return;
	let part = Array.from({ length: bottom - top }, () =>
		Array.from({ length: right - left }, () => ""),
	);
	paint(part, shapes, {
		edge,
		placeOf: (column, row) => [
			(left + column + 0.5 - startX) / size,
			(top + row + 0.5 - startY) / size,
		],
	});
	for (let [row, line] of part.entries())
		for (let [column, key] of line.entries()) if (key !== "") keys[top + row]![left + column] = key;
}

/** The bones of a wing: where it grows from, its wrist, the ends of its fingers, and where it joins the body again. */
interface Wing {
	root: Point;
	wrist: Point;
	fingers: readonly Point[];
	end: Point;
}

/** A place by how far it is from the feet: ahead of them, and over the floor. */
function at(across: number, up: number): Point {
	return [FLOOR[0] + across, FLOOR[1] - up];
}

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** How far it has gathered and how far it has struck, from 0 to 1; a hurt one does neither. */
function effortOf({ isHurt, thrust }: Moment): { drawn: number; struck: number } {
	return { drawn: isHurt ? 0 : Math.max(0, -thrust), struck: Math.max(0, thrust) };
}

/** A wing: one sheet of skin between thick bones, with a claw at its wrist. */
function drawWing(
	figure: LargeFigure,
	{ end, fingers, root, wrist }: Wing,
	skin: string,
	bone: string,
): void {
	let edge = [...fingers, end];
	let hem = edge.flatMap((tip, index) => {
		let next = edge[index + 1];
		if (next === undefined) return [tip];
		let folds = figure.breed.hem.map(([along, inward]) =>
			between(between(tip, next, along), wrist, inward),
		);
		return [tip, ...folds];
	});
	figure.draw(
		flat([root, wrist, ...hem], skin),
		...fingers.slice(1).map((tip) => limb([wrist, tip], 1.8, 0.9, bone)),
	);
	figure.draw(
		limb([wrist, fingers[0]!], 2.8, 1.2, bone),
		limb([root, wrist], 4.2, 3, bone),
		flat(
			[
				[wrist[0] - 2.6, wrist[1] - 1],
				[wrist[0] + (wrist[0] - fingers[0]![0]) * 0.1, wrist[1] - 9],
				[wrist[0] + 2.8, wrist[1] - 1],
			],
			"i",
		),
	);
}

/** A bend through some places with only as many joints as it needs, since each one costs time on every pixel. */
function bendOf(places: ReadonlyArray<Point>): Point[] {
	return curve(places).filter((_, index) => index % 2 === 0);
}

/** Large plates that stand along its back, as many as places. */
function drawSpines(figure: LargeFigure, places: ReadonlyArray<Point>, lean: number): void {
	figure.draw(
		...places.flatMap(([x, y]) => {
			let on: Place = (along, out) => [x + along, y + 3 - out];
			return figure.breed.plate(on, { half: 4.4, tall: 10, lean });
		}),
	);
}

/** Which leg it is: a hind one with its hock behind, a fore one from the side, or either as it is seen from the front. */
type Limb = "hind" | "fore" | "facing";

/** How far each joint of a leg is out of the line from the body to the foot, and how thick it is. */
const LEGS: Readonly<Record<Limb, { out: readonly [number, number]; radii: readonly number[] }>> = {
	hind: { out: [3.4, -5], radii: [10.4, 8, 3.8, 3.4] },
	fore: { out: [-2, 1.6], radii: [8.4, 7, 4, 3.4] },
	facing: { out: [2, 0.6], radii: [8.6, 7.4, 4, 3.6] },
};

/** A leg with a heavy thigh, a thin joint and a wide paw with three claws. */
function drawLeg(
	figure: LargeFigure,
	hip: Point,
	foot: Point,
	[kind, side]: readonly [Limb, number],
	tones: string,
): void {
	let { out, radii } = LEGS[kind];
	let on = (share: number, across: number): Point => [
		hip[0] + (foot[0] - hip[0]) * share + across * side,
		hip[1] + (foot[1] - 4 - hip[1]) * share,
	];
	let [x, y] = [foot[0] + (kind === "facing" ? 0 : 2), foot[1]];
	let key = tones.at(-2)!;
	figure.draw(
		shaped([hip, on(0.34, out[0]), on(0.68, out[1]), on(1, 0)], radii, tones),
		flat(
			[
				[x - 5, y - 6],
				[x + 3.6, y - 6],
				[x + 7.6, y - 2.6],
				[x + 8, y],
				[x - 8, y],
				[x - 7.6, y - 2.6],
			],
			key,
		),
		...[-5, 0, 5].map((across) =>
			flat(
				[
					[x + across - 1.8, y - 2.4],
					[x + across + 1.8, y - 2.4],
					[x + across + 0.8, y + 0.6],
					[x + across - 0.8, y + 0.6],
				],
				"i",
			),
		),
	);
}

/** The pale front of its belly or its throat, whose plates are only a few wide lines. */
function bellyOf(line: ReadonlyArray<Point>, from: number, to: number): Shape[] {
	let plates = line.slice(1, -1).map(([x, y], index) => {
		let [before, next] = [line[index]!, line[index + 2]!];
		let long = Math.hypot(next[0] - before[0], next[1] - before[1]) || 1;
		let half = (from + ((to - from) * (index + 1)) / line.length) * 0.94;
		let [dx, dy] = [((next[1] - before[1]) / long) * half, ((before[0] - next[0]) / long) * half];
		return limb(
			[
				[x - dx, y - dy],
				[x + dx, y + dy],
			],
			0.8,
			0.8,
			"e",
		);
	});
	return [limb(line, from, to, "d"), ...plates];
}

/** Where its nose points, in degrees, and how far its jaws are apart. */
interface Jaws {
	pitch: number;
	gape: number;
}

/** What the jaws do in a moment: barely apart as it breathes in, wide as it burns. */
function jawsOf({ isHurt, isTired, thrust }: Moment): Jaws {
	return choose<Jaws>(
		{ pitch: -6, gape: 0 },
		[isHurt, { pitch: 18, gape: 3 }],
		[isTired, { pitch: -20, gape: 4 }],
		[thrust < 0, { pitch: 16, gape: 2 }],
		[thrust > 0, { pitch: 2, gape: 8 + thrust * 5 }],
	);
}

/** The head from the side: a great skull with one swept horn on each side and a jaw as long as a person. */
function drawSideHead(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let { gape, pitch } = jawsOf(moment);
	let isShut = moment.isHurt || moment.isTired;
	let angle = (-pitch * Math.PI) / 180;
	let [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	let on = (ahead: number, down: number): Point => [
		x + ahead * cos - down * sin,
		y + ahead * sin + down * cos,
	];
	let horn = (ahead: number, tones: string): Shape[] =>
		figure.breed.horn((along, down) => on(ahead + along, down - 6), tones);
	figure.draw(...horn(4, "I"));
	let mouth =
		gape > 0
			? [
					flat([on(3, 4), on(19, 4), on(17, 5 + gape * 0.86), on(6, 6 + gape * 0.5)], "r"),
					ball(...on(9, 5 + gape * 0.36), 3.6, 1 + gape * 0.22, isShut ? "r" : "y"),
				]
			: [];
	figure.draw(limb([on(0, 6), on(9, 8 + gape * 0.5), on(18, 7 + gape)], 5, 3.4, "bc"), ...mouth);
	figure.draw(
		ball(x, y, 11, 10, "abc"),
		limb([on(5, 1.4), on(19, 1.6)], 7, 5.4, "abc"),
		ball(...on(20, -2.6), 3.4, 2.8, "ab"),
	);
	figure.mark(
		...[11, 19].map((ahead) =>
			flat([on(ahead - 1.8, 5.6), on(ahead + 1.8, 5.6), on(ahead, 10)], "w"),
		),
		ball(...on(21.4, -2.6), 1.2, 1, "o"),
	);
	figure.draw(...figure.breed.frill(on));
	figure.mark(
		...(isShut
			? [limb([on(3.4, -1.6), on(9, -0.8)], 0.8, 0.8, "o")]
			: [
					flat([on(2, -6), on(11, -2.4), on(9.4, 1.8), on(4.4, 1)], "o"),
					flat([on(3.6, -3.6), on(9.4, -1.6), on(8.4, 0.8), on(5, 0.2)], "x"),
					ball(...on(7.4, -0.8), 0.9, 1.5, "o"),
				]),
	);
	figure.draw(...horn(-4, "iI"));
}

/** Where the neck goes from the side: a raised S, folded back as it breathes in, and straight as it burns. */
function neckOf(moment: Moment, sunk: number): Point[] {
	let { drawn, struck } = effortOf(moment);
	if (moment.isTired) return [at(10, 27 - sunk), at(22, 29 - sunk), at(31, 17 - sunk)];
	let mix = (rest: Point, back: Point, far: Point): Point =>
		at(
			rest[0] + (back[0] - rest[0]) * drawn + (far[0] - rest[0]) * struck,
			rest[1] + (back[1] - rest[1]) * drawn + (far[1] - rest[1]) * struck - sunk,
		);
	return [
		mix([11, 29], [10, 29], [14, 29]),
		mix([23, 43], [22, 45], [28, 36]),
		mix([26, 65], [12, 68], [41, 44]),
	];
}

/** How much higher its wings are than at rest: up as it gathers, and hanging when it is spent. */
function liftOf(moment: Moment): number {
	let { drawn, struck } = effortOf(moment);
	return choose(
		moment.frame % 2 === 0 ? 0 : 1.4,
		[moment.isTired, -22],
		[moment.isHurt, -9],
		[drawn > 0, drawn * 6],
		[struck > 0, -5],
	);
}

/** The far wing and the near one from the side. */
function wingsOf(moment: Moment, sunk: number): readonly [far: Wing, near: Wing] {
	let { drawn, struck } = effortOf(moment);
	let lift = liftOf(moment);
	let sweep = struck * -5 - drawn * 3;
	let near: Wing = {
		root: at(0, 33 - sunk),
		wrist: at(-14 + sweep, 68 + lift - sunk),
		fingers: [at(-48 + sweep, 70 + lift * 1.2 - sunk), at(-46 + sweep, 41 + lift - sunk)],
		end: at(-15, 26 - sunk),
	};
	let far: Wing = {
		root: at(6, 34 - sunk),
		wrist: at(2 + sweep, 68 + lift - sunk),
		fingers: [at(-28 + sweep, 82 + lift - sunk)],
		end: at(-8, 34 - sunk),
	};
	return [far, near];
}

/** Its tail along some places, as thick as a leg, with the end of its breed. */
function drawTail(figure: LargeFigure, places: ReadonlyArray<Point>): void {
	let line = curve(places).filter((_, index) => index % 3 === 0);
	let [before, end] = [line.at(-2)!, line.at(-1)!];
	let [dx, dy] = [end[0] - before[0], end[1] - before[1]];
	let long = Math.hypot(dx, dy) || 1;
	let [aheadX, aheadY] = [dx / long, dy / long];
	let last = line.length - 1;
	figure.draw(
		...finsOf(figure.breed, line, 16, end[0] < line[0]![0] ? -1 : 1),
		shaped(
			line,
			line.map((_, index) => 10.4 - 8 * (index / last) ** 0.8),
			"abc",
		),
		...figure.breed.tip((ahead, across) => [
			end[0] + aheadX * ahead - aheadY * across,
			end[1] + aheadY * ahead + aheadX * across,
		]),
	);
}

/** A long part in pieces from joint to joint, so that a place is only asked of the bones beside it. */
function bonesOf(line: ReadonlyArray<Point>, radii: ReadonlyArray<number>, tones: string): Shape[] {
	return line
		.slice(1)
		.map((end, index) => shaped([line[index]!, end], [radii[index]!, radii[index + 1]!], tones));
}

/** Plates that stand along a line of joints, on the side its back is on. */
function finsOf(breed: Breed, line: ReadonlyArray<Point>, tall: number, way: number): Shape[] {
	return line.slice(1, -1).flatMap(([x, y], index) => {
		let [before, next] = [line[index]!, line[index + 2]!];
		let [dx, dy] = [next[0] - before[0], next[1] - before[1]];
		let long = Math.hypot(dx, dy) || 1;
		let on: Place = (along, out) => [
			x + (dx * along + dy * out * way) / long,
			y + (dy * along - dx * out * way) / long,
		];
		return breed.plate(on, { half: long * 0.36, tall: tall - index * 1.4, lean: long * 0.24 });
	});
}

/** The neck from the side: as thick as the chest it leaves, and thin under the jaw, with plates down its throat. */
function drawNeck(figure: LargeFigure, places: ReadonlyArray<Point>): void {
	let line = bendOf(places);
	let last = line.length - 1;
	let front = line.slice(0, -1).map(([x, y], index): Point => {
		let [toX, toY] = line[index + 1]!;
		let long = Math.hypot(toX - x, toY - y) || 1;
		return [x - ((toY - y) / long) * 4.6, y + ((toX - x) / long) * 4.6];
	});
	figure.draw(
		...finsOf(figure.breed, line, 17, 1),
		...bonesOf(
			line,
			line.map((_, index) => 12.6 - 6 * (index / last) ** 0.7),
			"abc",
		),
		...bellyOf(front, 4.8, 2.4),
	);
}

/** The trunk from the side: a barrel of a chest that swells as it breathes in, over a plated belly. */
function drawTrunk(figure: LargeFigure, push: number, y: number, drawn: number): void {
	let belly = [at(-10, 14 - y), at(0, 13.6 - y), at(9, 15 - y), at(16, 20 - y), at(18, 27 - y)];
	let glow = drawn > 0 ? [ball(...at(15 + push, 28 - y), 5 * drawn, 5 * drawn, "y")] : [];
	drawSpines(figure, [at(-20 + push, 33 - y), at(-9 + push, 37 - y)], 3);
	figure.draw(
		ball(...at(-10 + push, 23 - y), 18, 13, "abc"),
		ball(...at(9 + push, 26 - y), 16.4 + drawn * 2, 15.6 + drawn * 2, "abc"),
		...bellyOf(
			belly.map(([x, down]): Point => [x + push, down]),
			3,
			5,
		),
		...glow,
	);
}

/** It from the side. */
function drawSide(figure: LargeFigure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { drawn, struck } = effortOf(moment);
	let y = sink + (isTired ? 2 : 0);
	let push = struck * 3 - drawn * 2 - (isHurt ? 2 : 0);
	let [far, near] = wingsOf(moment, y);
	drawWing(figure, far, "f", "c");
	drawLeg(figure, at(-11 + push, 17 - y), at(-8 - step * 5, 2), ["hind", 1], "bc");
	drawLeg(figure, at(17 + push, 18 - y), at(21 + step * 5, 2), ["fore", 1], "bc");
	drawTail(figure, [
		at(-20 + push, 21 - y),
		at(-33, 13 - y),
		at(-43, 13 + struck * 5 - (isTired ? 5 : 0)),
		at(-46 - struck * 2, 24 - (isTired ? 16 : 0) + step * 2),
	]);
	let neck = neckOf(moment, y).map(([x, down]): Point => [x + push, down]);
	drawTrunk(figure, push, y, drawn);
	drawNeck(figure, neck);
	drawLeg(figure, at(-17 + push, 17 - y), at(-19 + step * 5 - struck * 2, 0), ["hind", 1], "abc");
	drawLeg(figure, at(9 + push, 18 - y), at(10 - step * 5 + struck * 4, 0), ["fore", 1], "abc");
	drawWing(figure, near, "e", "ab");
	let head = neck.at(-1)!;
	figure.head([head[0] - 3, head[1] + 6], () => drawSideHead(figure, head, moment));
}

/** Both wings from the front or from behind, open and mirrored. */
function drawWings(figure: LargeFigure, moment: Moment, sunk: number): void {
	let { struck } = effortOf(moment);
	let isBack = moment.view === "up";
	let lift = liftOf(moment);
	let wide = struck * 3;
	for (let side of [-1, 1]) {
		let on = (across: number, up: number): Point => at(side * across, up - sunk);
		let wing: Wing = {
			root: on(isBack ? 5 : 10, 34),
			wrist: on(27 + wide, 69 + lift),
			fingers: [on(52 + wide, 65 + lift * 1.1), on(46 + wide, 34 + lift * 0.6)],
			end: on(isBack ? 9 : 15, 22),
		};
		drawWing(figure, wing, side < 0 ? "e" : "f", side < 0 ? "ab" : "bc");
	}
}

/** The horn and the frill of one side of its head, from the front or from behind. */
function drawCrest(figure: LargeFigure, [x, y]: Point, side: number): void {
	let on: Place = (across, down) => [x + side * across, y + down];
	figure.draw(...figure.breed.ruff(on));
	figure.draw(...figure.breed.lyre(on, side < 0 ? "iI" : "I"));
}

/** The jaw from the front, with the breath already in the throat when it lets it out. */
function drawMaw(figure: LargeFigure, [x, y]: Point, gape: number, isLit: boolean): void {
	figure.draw(
		ball(x, y + 9 + gape * 0.7, 8, 4 + gape * 0.5, "bc"),
		ball(x, y + 8.6 + gape * 0.6, 6, 2 + gape * 0.5, "r"),
		ball(x, y + 9 + gape * 0.6, 4, 0.8 + gape * 0.36, isLit ? "y" : "r"),
	);
}

/** The head from the front: a broad brow and a heavy snout between horns that open like a lyre. */
function drawFrontHead(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let { gape } = jawsOf(moment);
	let isShut = moment.isHurt || moment.isTired;
	for (let side of [-1, 1]) drawCrest(figure, [x, y], side);
	figure.draw(ball(x, y, 12.4, 10.4, "abc"));
	if (gape > 0) drawMaw(figure, [x, y], gape, !isShut);
	figure.draw(ball(x, y + 7, 9, 5.8, "abc"));
	figure.mark(
		ball(x - 3, y + 5.4, 1.2, 0.9, "o"),
		ball(x + 3, y + 5.4, 1.2, 0.9, "o"),
		...[-1, 1].map((side) =>
			flat(
				[
					[x + side * 3.6, y + 10],
					[x + side * 7, y + 9],
					[x + side * 5, y + 14],
				],
				"w",
			),
		),
	);
	for (let side of [-1, 1]) {
		let on = (across: number, down: number): Point => [x + side * across, y + down];
		figure.mark(
			...(isShut
				? [limb([on(3.6, -1.4), on(8.6, -2)], 0.8, 0.8, "o")]
				: [
						flat([on(2.4, -1.6), on(10, -6), on(9.4, 0), on(4, 1.4)], "o"),
						flat([on(3.8, -1.2), on(8.8, -4), on(8.4, -0.6), on(4.6, 0.4)], "x"),
						ball(...on(5.8, -1.4), 0.9, 1.5, "o"),
					]),
		);
	}
}

/** The chest and the throat from the front, plated, which swell and shine as it breathes in. */
function drawChest(figure: LargeFigure, head: Point, sunk: number, drawn: number): void {
	let puff = drawn * 2;
	let base = at(0, 31 - sunk);
	let plates = [12, 18, 24, 30, 36, 42].map((up) => at(0, up - sunk));
	let glow = drawn > 0 ? [ball(base[0], base[1] + 2, 6 * drawn, 5.4 * drawn, "y")] : [];
	figure.draw(
		ball(...at(0, 24 - sunk), 20 + puff, 17 + puff, "abc"),
		limb([base, [head[0], Math.min(head[1] + 5, base[1])]], 14, 7.6, "abc"),
		...bellyOf(
			plates.filter(([, y]) => y > head[1] + 4),
			11 + puff,
			4.6,
		),
		...glow,
	);
}

/** It from the front: the plates of its throat and belly under a head that hangs over whoever looks. */
function drawDown(figure: LargeFigure, moment: Moment): void {
	let { isTired, sink, step } = moment;
	let { drawn, struck } = effortOf(moment);
	let y = sink + (isTired ? 2 : 0);
	drawWings(figure, moment, y);
	drawTail(figure, [at(12, 14 - y), at(25, 8), at(36, 8), at(42, 16 + step * 2)]);
	for (let side of [-1, 1])
		drawLeg(
			figure,
			at(side * 17, 15 - y),
			at(side * 21 + step * 1.4, 4),
			["facing", side],
			side < 0 ? "abc" : "bc",
		);
	let up = choose(55 + drawn * 6, [isTired, 28], [struck > 0, 49 - struck * 12]);
	let head = at(0, up - y);
	drawChest(figure, head, y, drawn);
	for (let side of [-1, 1])
		drawLeg(
			figure,
			at(side * 13, 17 - y),
			at(side * (13 + struck * 2), Math.max(0, step * side) * 3 - 0.6),
			["facing", side],
			"abc",
		);
	figure.head([head[0], head[1] + 8], () => drawFrontHead(figure, head, moment));
}

/** The head from behind; its snout shows past it when it burns. */
function drawBackHead(figure: LargeFigure, [x, y]: Point, { thrust }: Moment): void {
	if (thrust > 0)
		figure.draw(
			limb(
				[
					[x, y - 5],
					[x, y - 9 - thrust * 5],
				],
				7.4,
				6,
				"ab",
			),
		);
	for (let side of [-1, 1]) drawCrest(figure, [x, y], side);
	figure.draw(ball(x, y, 12, 10.4, "abc"));
}

/** It from behind: the wings on its back, a row of plates, and the tail coming toward whoever looks. */
function drawUp(figure: LargeFigure, moment: Moment): void {
	let { isTired, sink, step } = moment;
	let { drawn, struck } = effortOf(moment);
	let y = sink + (isTired ? 2 : 0);
	let up = choose(58 + drawn * 4, [isTired, 38], [struck > 0, 59 + struck * 3]);
	let head = at(0, up - y);
	figure.head([head[0], head[1] + 8], () => drawBackHead(figure, head, moment));
	for (let side of [-1, 1])
		drawLeg(figure, at(side * 14, 20 - y), at(side * 19, 5), ["facing", side], "bc");
	figure.draw(
		limb([[head[0], head[1] + 13], at(0, 30 - y)], 6.6, 13, "abc"),
		ball(...at(0, 27 - y), 17, 13, "abc"),
		ball(...at(0, 19 - y), 18, 13, "abc"),
	);
	for (let side of [-1, 1])
		drawLeg(
			figure,
			at(side * 14, 15 - y),
			at(side * 15, Math.max(0, step * side) * 3 - 0.6),
			["facing", side],
			"abc",
		);
	drawWings(figure, moment, y);
	drawSpines(
		figure,
		[50, 41, 32, 23].map((high) => at(0, high - y)).filter(([, down]) => down > head[1] + 6),
		0,
	);
	drawTail(figure, [
		at(0, 17 - y),
		at(3 + step, 8 - y + drawn * 3),
		at(15 + step * 2, 4 + drawn * 3),
		at(28 + step * 2 + struck * 4, 9 + drawn * 6 + struck * 4),
	]);
}

/** It on the floor: its neck laid ahead of it, its eyes shut, and a wing over its side like a tent come down. */
function drawFallen(figure: LargeFigure, moment: Moment): void {
	let still: Moment = { ...moment, isHurt: false, isTired: true, thrust: 0 };
	let far: Wing = {
		root: at(4, 20),
		wrist: at(-10, 38),
		fingers: [at(-38, 34)],
		end: at(-18, 12),
	};
	let near: Wing = {
		root: at(5, 21),
		wrist: at(-4, 28),
		fingers: [at(-36, 14), at(-26, -3)],
		end: at(6, 4),
	};
	drawWing(figure, far, "f", "c");
	drawTail(figure, [at(-16, 10), at(-30, 6), at(-40, 5), at(-45, 12)]);
	drawNeck(figure, [at(8, 13), at(20, 14), at(33, 9)]);
	figure.draw(
		ball(...at(-6, 12), 19, 13, "abc"),
		ball(...at(9, 12), 14, 12.6, "abc"),
		...bellyOf([at(-4, 3), at(5, 2), at(14, 4), at(20, 9)], 3, 4),
	);
	figure.head(at(30, 9), () => drawSideHead(figure, at(35, 12), still));
	drawLeg(figure, at(15, 7), at(22, -4), ["fore", 1], "abc");
	drawWing(figure, near, "e", "ab");
}

/** Draws it in a moment. */
function drawDragon(moment: Moment, color: DragonColor): Figure {
	let figure = new LargeFigure(BREEDS[color]);
	let isDown = moment.pose === "fall" && moment.frame === 1;
	let draw = isDown ? drawFallen : { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	draw(figure, moment);
	return figure;
}

/** The dragon of a color. */
function dragonOf(color: DragonColor): StyleCreature {
	return {
		head: BREEDS[color].head,
		drawing: {
			...SIZE,
			feet: FEET,
			shadow: 4.6,
			rest: null,
			draw: (moment) => drawDragon(moment, color),
			palettes: BREEDS[color].palettes,
		},
	};
}

/** The dragons by color. */
export const DRAGONS: Readonly<Record<DragonColor, StyleCreature>> = {
	red: dragonOf("red"),
	blue: dragonOf("blue"),
	white: dragonOf("white"),
	black: dragonOf("black"),
	green: dragonOf("green"),
};
