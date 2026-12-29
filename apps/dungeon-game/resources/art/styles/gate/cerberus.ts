/**
 * Cerberus: one black dog with three heads and a collar of embers on each neck. The heads take turns, one that
 * bites, one that breathes fire and one that howls, and only the one whose turn it is has its eyes lit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { Grid } from "../../sprite";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** The size of its picture and the place of its feet. */
const SIZE = { width: 80, height: 60 } as const;
const FEET: Point = [40, 52];

/** A small grid of keys that is asked only where it is, which keeps a large drawing quick. */
function spots(grid: Grid, x: number, y: number): Shape {
	let box = { left: x, top: y, right: x + grid[0]!.length, bottom: y + grid.length };
	return Object.assign(pixels(grid, x, y), { box });
}

/** What each head does with its turn, by the phase that gives it. */
const TURNS = ["bite", "fire", "howl"] as const;

/** What one of the heads does. */
interface HeadState {
	turn: (typeof TURNS)[number];
	isLeading: boolean;
	/** How far its jaws are apart, in pixels. */
	gape: number;
	/** How far its nose points up, in degrees. */
	pitch: number;
}

/** What a head does in a moment: only the one that leads opens its mouth. */
function stateOf(index: number, { isHurt, isTired, phase, thrust }: Moment): HeadState {
	let turn = TURNS[index]!;
	let isLeading = phase === index;
	let isActing = isLeading && thrust !== 0 && !isHurt;
	let gape = choose(0, [isActing && thrust < 0, 3], [isActing, 5], [isTired && isLeading, 2]);
	let pitch = choose(
		isLeading ? 4 : -6,
		[isTired, -24],
		[isActing && turn === "howl", 58],
		[isActing && turn === "fire" && thrust < 0, 22],
		[isActing && turn === "bite" && thrust < 0, 14],
	);
	return { turn, isLeading, gape, pitch };
}

/** A collar around a neck, whose embers glow. */
function drawCollar(figure: Figure, from: Point, to: Point): void {
	figure.draw(limb([from, to], 1.9, 1.9, "de"));
	for (let share of [0.15, 0.5, 0.85])
		figure.mark(
			ball(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, 0.9, 0.9, "y"),
		);
}

/** A head from the side, turned around its middle by where its nose points. */
function drawSideHead(figure: Figure, [x, y]: Point, state: HeadState, moment: Moment): void {
	let { gape, isLeading, pitch, turn } = state;
	let angle = (-pitch * Math.PI) / 180;
	let [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	let at = (ahead: number, down: number): Point => [
		x + ahead * cos - down * sin,
		y + ahead * sin + down * cos,
	];
	let laid = moment.isHurt || moment.isTired || moment.thrust < 0 ? 3 : 0;
	let ear = (ahead: number, key: string): Shape =>
		flat([at(ahead - 3, -3), at(ahead - 4 - laid, -10.6 + laid), at(ahead + 2, -4)], key);
	figure.draw(ear(-0.6, "c"));
	if (gape > 0) {
		figure.draw(limb([at(1, 3), at(9, 4 + gape)], 2.4, 1.5, "bc"));
		figure.mark(flat([at(2, 2.6), at(11, 2.4), at(9.6, 3.4 + gape)], turn === "fire" ? "e" : "r"));
		if (turn === "fire") figure.mark(ball(...at(8, 3 + gape * 0.4), 2, 1.6, "y"));
	}
	figure.draw(ball(x, y, 6.2, 5.6, "abc"), limb([at(2, 1), at(10.6, 1.4)], 3.6, 2.4, "abc"));
	figure.draw(ear(1.6, "a"));
	let brow = at(2.4, -1.6);
	let nose = at(12, -0.4);
	figure.mark(ball(nose[0], nose[1], 1.5, 1.3, "o"));
	if (gape > 0) for (let ahead of [6, 9.6]) figure.mark(ball(...at(ahead, 3.6), 0.8, 1.2, "w"));
	else
		figure.mark(limb([at(5, 3.4), at(11, 3)], 0.5, 0.5, "o"), ball(...at(9, 3.6), 0.7, 0.9, "w"));
	let isLit = isLeading && !moment.isHurt && !moment.isTired;
	let eye = isLit ? ["xxx", ".xx"] : ["ooo", "..."];
	figure.mark(spots(eye, Math.round(brow[0] - 1), Math.round(brow[1] - 1)));
}

/** A howl from the front: the head thrown back, so the jaws open at the top of it and the eyes are slits. */
function drawHowl(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y - 3.4, 4, 6, "ab"));
	figure.mark(
		ball(x, y - 8, 1.8, 1.2, "o"),
		ball(x, y - 3.6, 2.6, 2.9, "o"),
		ball(x, y - 3, 1.8, 2, "r"),
		spots(["xx.....xx"], Math.round(x - 4.5), Math.round(y + 2)),
	);
}

/** A head from the front, whose muzzle leans a little to its own side. */
function drawFrontHead(figure: Figure, [x, y]: Point, state: HeadState, moment: Moment): void {
	let { gape, isLeading, pitch, turn } = state;
	let laid = moment.isHurt || moment.isTired || moment.thrust < 0 ? 3 : 0;
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 1.6, y - 3],
					[x + side * (6 + laid), y - 10.6 + laid * 1.3],
					[x + side * 6.6, y],
				],
				side < 0 ? "a" : "c",
			),
		);
	figure.draw(ball(x, y, 6.6, 5.8, "abc"));
	if (pitch > 40) {
		drawHowl(figure, [x, y]);
		return;
	}
	if (gape > 0) {
		figure.draw(ball(x, y + 4 + gape * 0.6, 3.6, 2 + gape * 0.5, "bc"));
		figure.mark(ball(x, y + 4 + gape * 0.5, 2.7, 1.4 + gape * 0.5, turn === "fire" ? "e" : "r"));
		if (turn === "fire") figure.mark(ball(x, y + 4.4 + gape * 0.5, 1.6, 0.8 + gape * 0.3, "y"));
	}
	figure.draw(ball(x, y + 3 - pitch * 0.06, 3.9, 2.9, "ab"));
	figure.mark(spots(["oooo", ".oo."], Math.round(x - 2), Math.round(y + 1 - pitch * 0.06)));
	figure.mark(
		spots(
			[gape > 0 ? "w..w" : ".oo.", gape > 0 ? "w..w" : "w..w"],
			Math.round(x - 2),
			Math.round(y + 5),
		),
	);
	let isLit = isLeading && !moment.isHurt && !moment.isTired;
	let top = Math.round(y - 2.6);
	figure.mark(
		spots(isLit ? ["xx.", ".xx"] : ["oo.", ".oo"], Math.round(x - 5), top),
		spots(isLit ? [".xx", "xx."] : [".oo", "oo."], Math.round(x + 2), top),
	);
}

/** The back of a head: two ears and a stripe of ember down the fur of the one that leads. */
function drawBackHead(figure: Figure, [x, y]: Point, { isLeading, pitch }: HeadState): void {
	let isHowling = pitch > 40;
	if (isHowling) figure.draw(ball(x, y - 6, 3, 4, "ab"));
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 1.6, y - 3],
					[x + side * (6 + (isHowling ? 2 : 0)), y - 10.6 + (isHowling ? 6 : 0)],
					[x + side * 6.6, y],
				],
				side < 0 ? "a" : "c",
			),
		);
	figure.draw(ball(x, y, 6.6, 6, "abc"));
	figure.mark(
		flat(
			[
				[x - 1.6, y - 5],
				[x + 1.6, y - 5],
				[x, y + 3],
			],
			isLeading ? "e" : "c",
		),
	);
}

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** A broad paw of three toes with its claws. */
function drawPaw(figure: Figure, [x, y]: Point, isSide: boolean, tones: string): void {
	let toes = isSide ? [-1.6, 1.8, 4.6] : [-3.8, 3.8, 0];
	figure.draw(
		ball(x, y - 0.8, 4.4, 2.8, tones),
		...toes.map((across) => ball(x + across, y + 0.4, 2.7, 2.2, tones)),
	);
	for (let across of isSide ? [-1, 2, 5] : [-4, -0.5, 3])
		figure.mark(spots(["w"], Math.round(x + across), Math.round(y + 1)));
}

/** A foreleg from its side: the shoulder, an elbow bent backwards, the forearm and a thin wrist. */
function drawForeleg(figure: Figure, hip: Point, foot: Point, tones: string): void {
	let elbow = between(hip, foot, 0.45);
	let wrist: Point = [foot[0] - 0.6, foot[1] - 3.4];
	figure.draw(
		shaped(
			[hip, [elbow[0] - 2.6, elbow[1]], between(elbow, wrist, 0.5), wrist],
			[6, 3.6, 3.8, 2.3],
			tones,
		),
	);
	drawPaw(figure, foot, true, tones);
}

/** A hind leg from its side: a round haunch, the knee ahead, the hock bent backwards and the paw. */
function drawHindleg(figure: Figure, hip: Point, foot: Point, tones: string): void {
	let knee: Point = [(hip[0] + foot[0]) / 2 + 3, hip[1] + 4.4];
	let hock: Point = [foot[0] - 4, foot[1] - 5];
	figure.draw(
		ball(hip[0], hip[1] - 1, 7, 6.6, tones),
		shaped([hip, knee, hock, [foot[0] - 1.4, foot[1] - 1]], [6, 4.2, 2.2, 2.2], tones),
	);
	drawPaw(figure, foot, true, tones);
}

/** A leg from the front or from behind, bowed outwards at the elbow and thin over the paw. */
function drawLeg(figure: Figure, hip: Point, foot: Point, tones: string, side: number): void {
	let elbow: Point = [(hip[0] + foot[0]) / 2 + side * 1.6, (hip[1] + foot[1]) / 2 - 1];
	figure.draw(shaped([hip, elbow, [foot[0], foot[1] - 2.6]], [5.8, 4.4, 2.6], tones));
	drawPaw(figure, foot, false, tones);
}

/** It from the side: the first head nearest, the others up behind it. */
function drawSide(figure: Figure, moment: Moment): void {
	let { frame, isHurt, isTired, sink, step, thrust } = moment;
	let [lunge, crouch] = [Math.max(0, thrust), isHurt ? 0 : Math.max(0, -thrust)];
	let [x, y] = [34 + lunge * 3 - crouch * 2 - (isHurt ? 2 : 0), 32 + sink + crouch];
	let floor = FEET[1];
	drawHindleg(figure, [x - 7, y + 4], [31 - step * 3 - lunge * 3, floor - 1], "bc");
	drawForeleg(figure, [x + 12, y + 4], [50 + step * 3 + lunge * 6, floor - 1 - lunge * 2], "bc");
	figure.draw(
		limb(
			curve([
				[x - 12, y - 3],
				[x - 19, y - 6 - crouch * 4],
				[x - 20 + step, y - 14 + lunge * 5 + (isTired ? 14 : 0)],
			]),
			3,
			1,
			"abc",
		),
	);
	let heads = [
		[13, -1, 26, -1],
		[10, -6, 20, -10],
		[2, -8, 6, -18],
	] as const;
	let isBehind = [2, 1];
	let place = (index: number): void => {
		let [neckX, neckY, headX, headY] = heads[index]!;
		let state = stateOf(index, moment);
		let lead = state.isLeading ? 1 : 0;
		let breath = (frame + index) % 2 === 0 ? 0 : 0.8;
		let head: Point = [
			x + headX + lead * (2 + lunge * 4 - crouch * 4) - (isHurt ? 2 : 0),
			y + headY + breath - lead * (3 - lunge * 3) + (isTired ? 8 : 0),
		];
		let neck: Point = [x + neckX, y + neckY];
		figure.draw(limb([neck, head], 6, 4.4, "abc"));
		let middle: Point = [neck[0] + (head[0] - neck[0]) * 0.5, neck[1] + (head[1] - neck[1]) * 0.5];
		let [dx, dy] = [head[0] - neck[0], head[1] - neck[1]];
		let long = Math.hypot(dx, dy);
		let across: Point = [(-dy / long) * 4.6, (dx / long) * 4.6];
		drawCollar(
			figure,
			[middle[0] - across[0], middle[1] - across[1]],
			[middle[0] + across[0], middle[1] + across[1]],
		);
		figure.head(neck, () => drawSideHead(figure, head, state, moment));
	};
	for (let index of isBehind) place(index);
	figure.draw(ball(x - 5, y, 12, 8.6, "abc"), ball(x + 9, y - 1, 11, 10, "abc"));
	figure.mark(
		ball(x + 12, y + 5, 6, 3, "c"),
		limb(
			[
				[x - 12, y - 2],
				[x - 4, y - 5],
				[x + 2, y - 4],
			],
			1,
			0.6,
			"a",
		),
	);
	drawHindleg(figure, [x - 9, y + 5], [25 + step * 3 - lunge * 5, floor], "abc");
	drawForeleg(figure, [x + 10, y + 6], [44 - step * 3 + lunge * 8, floor - lunge * 3], "abc");
	place(0);
}

/** Where the three heads are from the front or from behind, by their order. */
function placesOf(
	[x, y]: Point,
	moment: Moment,
): Array<readonly [head: Point, neck: Point, state: HeadState]> {
	let { frame, isHurt, isTired, thrust, view } = moment;
	let way = view === "up" ? -1 : 1;
	let [lunge, crouch] = [Math.max(0, thrust), isHurt ? 0 : Math.max(0, -thrust)];
	let ahead = view === "up" ? -1 : 1;
	return [0, 1, 2].map((index) => {
		let state = stateOf(index, moment);
		let side = (index - 1) * way;
		let lead = state.isLeading ? 1 : 0;
		let breath = (frame + index) % 2 === 0 ? 0 : 0.8;
		let head: Point = [
			x + side * (15 + lead),
			y -
				(side === 0 ? 15 : 11) +
				breath +
				(isTired ? 7 : 0) +
				lead * (ahead * lunge * (side === 0 ? 3 : 6) - 3 - crouch * 2),
		];
		return [head, [x + side * 7, y - 2], state] as const;
	});
}

/** It from the front: three faces over one chest. */
function drawDown(figure: Figure, moment: Moment): void {
	let { sink, step, thrust } = moment;
	let [x, y] = [FEET[0], 31 + sink];
	let floor = FEET[1];
	figure.draw(
		limb(
			curve([
				[x + 6, y - 2],
				[x + 14, y + 4],
				[x + 21, y + 2 - step],
			]),
			2.6,
			1,
			"abc",
		),
	);
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 9, y + 6], [x + side * 11, floor - 2], "bc", side);
	figure.draw(ball(x, y + 2, 13, 11, "abc"));
	figure.mark(ball(x, y + 7, 6, 4, "c"));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 6, y + 7],
			[x + side * (6 + Math.max(0, thrust)), floor + 0.5 - Math.max(0, step * side) * 2.4],
			"abc",
			side,
		);
	let places = placesOf([x, y], moment);
	let rest = [places[1]!, places[0]!, places[2]!].filter(([, , { isLeading }]) => !isLeading);
	let leading = places.filter(([, , { isLeading }]) => isLeading);
	for (let [head, neck, state] of [...rest, ...leading]) {
		figure.draw(limb([neck, head], 6, 5, "abc"));
		drawCollar(
			figure,
			[(neck[0] + head[0]) / 2 - 5, head[1] + 7.6],
			[(neck[0] + head[0]) / 2 + 5, head[1] + 7.6],
		);
		figure.head(neck, () => drawFrontHead(figure, head, state, moment));
	}
}

/** It from behind: the rump and the whip of its tail under the backs of three heads. */
function drawUp(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let [x, y] = [FEET[0], 32 + sink];
	let floor = FEET[1];
	let crouch = Math.max(0, -thrust);
	for (let [head, neck, state] of placesOf([x, y], moment)) {
		figure.head(neck, () => drawBackHead(figure, head, state));
		figure.draw(
			limb(
				[[neck[0] * 0.6 + head[0] * 0.4, neck[1] * 0.4 + head[1] * 0.6 + 3], neck],
				5,
				6.4,
				"abc",
			),
		);
		let middle: Point = [(neck[0] + head[0]) / 2, (neck[1] + head[1]) / 2 + 2];
		drawCollar(figure, [middle[0] - 5, middle[1]], [middle[0] + 5, middle[1]]);
	}
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 9, y + 2], [x + side * 11.6, floor - 3], "bc", side);
	figure.draw(ball(x, y - 1, 13, 7, "abc"), ball(x, y + 5, 11.4, 9, "abc"));
	figure.mark(
		limb(
			[
				[x, y - 6],
				[x, y + 1],
			],
			1.2,
			0.6,
			"c",
		),
	);
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 7, y + 8],
			[x + side * 7.4, floor + 0.5 - Math.max(0, step * side) * 2.4],
			"abc",
			side,
		);
	let tip: Point = [x + 9 + step * 2, y + (isTired ? 14 : 5) - crouch * 12];
	figure.draw(limb(curve([[x, y + 3], [x + 3 + step, y + 9 - crouch * 7], tip]), 2.8, 1, "abc"));
	figure.draw(ball(tip[0], tip[1], 2, 2.4, "de"));
}

/** Draws it in a moment. */
function drawCerberus(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	let draw = { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	draw(figure, moment);
	return figure;
}

/** Cerberus. */
export const CERBERUS: StyleCreature = {
	phases: 3,
	head: 44,
	drawing: {
		...SIZE,
		feet: FEET,
		shadow: 1.9,
		rest: "back",
		draw: drawCerberus,
		palettes: coatsOf({
			a: "#746c90",
			b: "#443e5c",
			c: "#2a2440",
			d: "#f08040",
			e: "#c04030",
			f: "#702030",
			y: "#ffe070",
			r: "#a83048",
			x: "#ffd040",
		}),
	},
};
