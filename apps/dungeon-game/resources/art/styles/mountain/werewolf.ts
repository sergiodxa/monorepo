/**
 * The Werewolf: a wolf that walks on two legs, bent under its mane, with arms so long that its claws nearly touch the
 * floor. Once it is hurt its mane stands up, its jaws stay open and little is left of its trousers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, shaped } from "../../creatures/figure";

/** The size of its picture and the place of its feet. */
const SIZE = { width: 76, height: 62 } as const;
const FEET: Point = [38, 54];

/** Places around a hand or a foot, by how far they are ahead of it and to its side as it points. */
function around([x, y]: Point, angle: number, places: ReadonlyArray<Point>): Point[] {
	let turn = (angle * Math.PI) / 180;
	let [sin, cos] = [Math.sin(turn), Math.cos(turn)];
	return places.map(([ahead, across]) => [
		x + sin * ahead + cos * across,
		y - cos * ahead + sin * across,
	]);
}

/** The joints of an arm, whose elbow goes out behind it: shoulder, upper arm, elbow, forearm and wrist. */
function jointsOf(from: Point, to: Point, bend: number): Point[] {
	let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
	let long = Math.hypot(dx, dy) || 1;
	let on = (share: number, out: number): Point => [
		from[0] + dx * share - (dy / long) * out,
		from[1] + dy * share + (dx / long) * out,
	];
	return [from, on(0.24, bend * 0.6), on(0.5, bend), on(0.76, bend * 0.6), to];
}

/** Whether it has lost its temper, which is its second phase. */
function isWild({ phase }: Moment): boolean {
	return phase > 0;
}

/** Places on both sides of a middle line, by how far they are across it and down. */
function mirrored([x, y]: Point, half: ReadonlyArray<Point>): Point[] {
	let left = half.map(([across, down]): Point => [x - across, y + down]);
	let right = half.map(([across, down]): Point => [x + across, y + down]);
	return [...left, ...right.reverse()];
}

/** The mane from the front or from behind: a dark crown of large points around the head and over the shoulders. */
function drawMane(figure: Figure, [x, y]: Point, moment: Moment): void {
	let up = isWild(moment) ? 3.4 : 0;
	figure.draw(
		flat(
			mirrored(
				[x, y],
				[
					[0, 15],
					[4, 11],
					[7, 15],
					[9, 9],
					[14 + up * 0.6, 10],
					[11, 4],
					[15 + up, 1 - up * 0.4],
					[10, -2],
					[14 + up, -5 - up],
					[8, -6],
					[0, -6 - up],
				],
			),
			"c",
		),
	);
}

/** The mane from the side, which runs from its brow down its bent back. */
function drawSideMane(figure: Figure, [x, y]: Point, [backX, backY]: Point, moment: Moment): void {
	let up = isWild(moment) ? 3.4 : 0;
	figure.draw(
		flat(
			[
				[x + 1, y - 6],
				[x - 6, y - 11 - up],
				[x - 6, y - 6],
				[x - 13 - up * 0.6, y - 9 - up],
				[x - 11, y - 2],
				[backX - 8 - up, backY - 9 - up * 0.6],
				[backX - 7, backY - 2],
				[backX - 13 - up, backY],
				[backX - 7, backY + 5],
				[backX + 2, backY + 4],
				[x - 1, y + 9],
				[x + 3, y + 4],
			],
			"c",
		),
	);
}

/** The bushy tail, thin where it starts, which goes up as it gathers. */
function drawTail(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let lift = Math.max(0, -thrust) * 7;
	let way = view === "up" ? 1 : -1;
	let far = view === "side" ? 17 : 15;
	let end: Point = [x + way * far, y - 3 - lift + step];
	figure.draw(
		shaped(
			[
				[x + way * 3, y + 2],
				[x + way * far * 0.5, y + 5 - lift * 0.4],
				[x + way * far * 0.84, y + 3 - lift * 0.8],
				end,
			],
			[1.8, 3, 4.6, 1.2],
			"abc",
		),
	);
}

/** A wide paw with three claws at its front. */
function drawPaw(figure: Figure, [x, y]: Point, isSide: boolean): void {
	let ahead = isSide ? 2.4 : 0;
	figure.draw(
		flat(
			[
				[x - 2.6, y - 4],
				[x + 2.4 + ahead * 0.6, y - 4],
				[x + 5.4 + ahead, y - 1.6],
				[x + 5.4 + ahead, y + 0.6],
				[x - 5 + ahead, y + 0.6],
				[x - 5 + ahead, y - 1.6],
			],
			"b",
		),
		...[-3.4, 0, 3.4].map((across) =>
			flat(
				[
					[x + across + ahead - 1, y - 0.8],
					[x + across + ahead + 1, y - 0.8],
					[x + across + ahead, y + 1.4],
				],
				"w",
			),
		),
	);
}

/** The legs of a beast: a full haunch, the hock bent back, and a paw. */
function drawLegs(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, step, thrust, view } = moment;
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let wide = thrust > 0 || isHurt ? side * 1.6 : 0;
		let foot: Point = [
			FEET[0] + side * (isSide ? 2.4 : 6.4) + (isSide ? step * side * 4.6 : 0) + wide,
			FEET[1] - (step * side > 0 ? 1.8 : 0),
		];
		let hip: Point = [x + side * (isSide ? 1.4 : 5), y];
		let tall = foot[1] - hip[1];
		figure.draw(
			shaped(
				[
					hip,
					[hip[0] + (isSide ? 2.6 : side * 1.8), hip[1] + tall * 0.32],
					[foot[0] + (isSide ? -3.6 : side * 0.8), hip[1] + tall * 0.62],
					[foot[0], foot[1] - 2.4],
				],
				[5, 4.8, 2, 1.9],
				isSide && side < 0 ? "bc" : "abc",
			),
		);
		drawPaw(figure, foot, isSide);
	}
}

/** The chest, as wide as it can be over a thin waist, and what is left of its trousers. */
function drawTrunk(figure: Figure, [x, y]: Point, hip: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let [half, low] = [isSide ? 5.4 : 7, isWild(moment) ? 4.4 : 8];
	figure.draw(
		shaped([[x, y], [(x + hip[0]) / 2, (y + hip[1]) / 2], hip], [isSide ? 8.4 : 10, 7, 5], "abc"),
	);
	figure.draw(
		flat(
			[
				[hip[0] - half + 0.6, hip[1] - 2],
				[hip[0] + half - 0.6, hip[1] - 2],
				[hip[0] + half + 1, hip[1] + low - 1.6],
				[hip[0] + half * 0.5, hip[1] + low + 0.6],
				[hip[0], hip[1] + 3.4],
				[hip[0] - half * 0.5, hip[1] + low - 1],
				[hip[0] - half - 1, hip[1] + low + 1],
			],
			"e",
		),
	);
	if (moment.view !== "down") return;
	figure.mark(
		flat(
			mirrored(
				[x, y],
				[
					[0, 9],
					[2.6, 5],
					[4, 7],
					[5.4, 0],
				],
			),
			"m",
		),
	);
}

/** Where a hand is from its shoulder: low at rest, up and open as it gathers, and across as it strikes. */
function handFrom([x, y]: Point, side: number, moment: Moment): Point {
	let { isHurt, isTired, step, thrust, view } = moment;
	if (view === "side")
		return choose<Point>(
			[x + 6 + side * step * 3, y + 14],
			[isHurt, [x + 3, y + 10]],
			[isTired, [x + 8, y + 17]],
			[thrust < 0, [x - 8 - thrust * 2, y - 9 + thrust * 3]],
			[thrust > 0, [x + 13 + thrust * 4, y + 2 + side * 2 + thrust * 2]],
		);
	return choose<Point>(
		[x + side * 4, y + 15 + step * side],
		[isHurt, [x + side * 7, y + 7]],
		[isTired, [x - side * 1, y + 17]],
		[thrust < 0, [x + side * 6, y - 9 + thrust * 4]],
		[thrust > 0, [x - side * 4, view === "up" ? y - 11 : y + 11 + thrust * 4]],
	);
}

/** A hand between a paw and a fist: a wide palm, a thumb, and claws that grow as it strikes. */
function drawHand(figure: Figure, at: Point, angle: number, thumb: number, long: number): void {
	let claws = [-1, 0, 1].map((across) =>
		flat(
			around(at, angle, [
				[3.6, across * 2.6 - 1.2],
				[long, across * 3.6],
				[3.6, across * 2.6 + 1.2],
			]),
			"w",
		),
	);
	figure.draw(
		...claws,
		flat(
			around(at, angle, [
				[0, thumb * 1.6],
				[1.6, thumb * 5.2],
				[3.6, thumb * 4.4],
				[3, thumb],
			]),
			"b",
		),
		flat(
			around(at, angle, [
				[-1.4, -2],
				[1.4, -3.8],
				[4.6, -3.4],
				[4.6, 3.4],
				[1.4, 3.8],
				[-1.4, 2],
			]),
			"b",
		),
	);
}

/** An arm: a round shoulder, a thin elbow with a long tuft, a forearm as thick as a leg, and the hand. */
function drawArm(figure: Figure, from: Point, side: number, moment: Moment): void {
	let isSide = moment.view === "side";
	let to = handFrom(from, side, moment);
	let isUp = to[1] < from[1];
	let bend = isUp ? side : -side;
	let joints = jointsOf(from, to, (isSide ? 1 : bend) * 3.6);
	let [x, y] = joints[2]!;
	let out = isSide ? -1 : side;
	figure.draw(
		flat(
			[
				[x, y - 3.4],
				[x + out * 7, y - 1.6],
				[x + out * 4, y + 1],
				[x + out * 5.6, y + 5],
				[x, y + 3],
			],
			"c",
		),
	);
	figure.draw(shaped(joints, [4.8, 4.4, 2.1, 4, 2.3], isSide && side < 0 ? "bc" : "abc"));
	let reaching = isSide && moment.thrust > 0 ? 95 : 180;
	let angle = isUp ? side * (isSide ? -20 : 14) : reaching;
	let long = (moment.thrust === 0 ? 7.4 : 9.6) + (isWild(moment) ? 1 : 0);
	drawHand(figure, to, angle, isSide || !isUp ? side : -side, long);
}

/** How far its jaws are open: all the way to strike, and always a little once it is wild. */
function gapeOf(moment: Moment): number {
	if (moment.isHurt) return 0;
	return choose(isWild(moment) ? 2.4 : 0, [moment.thrust !== 0, 4], [moment.isTired, 2.4]);
}

/** An ear: tall and pointed, laid back when it is hurt or tired. */
function earOf([x, y]: Point, lean: number, down: number, key: string): Shape {
	return flat(
		[
			[x - 3.4, y + 3],
			[x + lean, y - 9 + down],
			[x + 3.4, y + 2.4],
		],
		key,
	);
}

/** The eyes, slanted under the brow, or shut. */
function eyeOf([x, y]: Point, way: number, isShut: boolean): Shape[] {
	if (isShut)
		return [
			limb(
				[
					[x - 2, y],
					[x + 2, y + way * 0.6],
				],
				0.8,
				0.8,
				"o",
			),
		];
	return [
		flat(
			[
				[x - way * 3, y - 3.2],
				[x + way * 2.4, y - 0.8],
				[x + way * 1.6, y + 1.8],
				[x - way * 2.4, y + 1.4],
			],
			"o",
		),
		ball(x - way * 0.3, y, 1.7, 1.2, "x"),
	];
}

/** The head from the side: a flat brow and a muzzle longer than the skull, with its fangs out. */
function drawSideHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isShut = moment.isHurt || moment.isTired;
	let down = isShut ? 5 : 0;
	let gape = gapeOf(moment);
	figure.draw(earOf([x + 1, y - 5], -3 - down, down, "c"));
	figure.draw(
		shaped(
			[
				[x + 1, y + 4],
				[x + 12, y + 5 + gape],
			],
			[3.4, 1.8],
			"mM",
		),
		flat(
			[
				[x + 3, y + 3],
				[x + 14, y + 3],
				[x + 12, y + 4 + gape],
			],
			gape > 0 ? "r" : "o",
		),
	);
	figure.draw(
		flat(
			[
				[x - 2, y - 2],
				[x - 9, y + 3],
				[x - 5, y + 4],
				[x - 7, y + 9],
				[x + 2, y + 5],
			],
			"m",
		),
		ball(x, y, 7, 6.2, "abb"),
		shaped(
			[
				[x + 3, y + 0.4],
				[x + 14, y + 1.8],
			],
			[4.6, 2.5],
			"ab",
		),
		...[6, 11.4].map((ahead) =>
			flat(
				[
					[x + ahead - 1.3, y + 3.4],
					[x + ahead + 1.3, y + 3.4],
					[x + ahead, y + 6.6],
				],
				"w",
			),
		),
		ball(x + 15.6, y + 0.4, 2, 1.7, "o"),
	);
	figure.mark(...eyeOf([x + 4, y - 1.4], 1, isShut));
	figure.draw(earOf([x - 3, y - 4.4], -3 - down, down, "a"));
}

/** The ears from the front or from behind, wide apart and as tall as the skull. */
function drawEars(figure: Figure, [x, y]: Point, moment: Moment): void {
	let down = moment.isHurt || moment.isTired ? 6 : 0;
	for (let side of [-1, 1]) {
		let tip: Point = [x + side * (9 + down * 0.7), y - 17 + down];
		figure.draw(flat([[x + side * 1.6, y - 4], tip, [x + side * 9, y - 1]], side < 0 ? "a" : "b"));
		if (moment.view === "down")
			figure.mark(
				flat(
					[
						[x + side * 4, y - 4.6],
						[tip[0] - side * 0.6, tip[1] + 3.4],
						[x + side * 7.6, y - 3],
					],
					"c",
				),
			);
	}
}

/** The head from the front: tufts on its cheeks, and a long muzzle with the nose at its end over two fangs. */
function drawFrontHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isShut = moment.isHurt || moment.isTired;
	let gape = gapeOf(moment);
	drawEars(figure, [x, y], moment);
	figure.draw(
		flat(
			mirrored(
				[x, y],
				[
					[4, -4],
					[8, -2],
					[13, 2],
					[9.4, 3.4],
					[11, 8],
					[6, 7],
					[4, 10],
				],
			),
			"b",
		),
		ball(x, y - 1, 8.4, 6.4, "abb"),
	);
	figure.draw(
		ball(x, y + 8.4 + gape * 0.7, 4.4, 3.2 + gape * 0.4, "mM"),
		ball(x, y + 8 + gape * 0.6, 3.2, 1.6 + gape * 0.5, gape > 0 ? "r" : "o"),
		...[-1, 1].map((side) =>
			flat(
				[
					[x + side * 1.4, y + 7.4],
					[x + side * 4.2, y + 7.4],
					[x + side * 3, y + 11.4],
				],
				"w",
			),
		),
	);
	figure.draw(
		shaped(
			[
				[x, y - 1],
				[x, y + 5],
			],
			[3.2, 4.8],
			"ab",
		),
		ball(x, y + 4.6, 2.9, 2.1, "o"),
	);
	for (let side of [-1, 1]) figure.mark(...eyeOf([x + side * 5, y - 1.4], -side, isShut));
}

/** The head from behind, sunk in the mane, with only its ears and its crown out. */
function drawBackHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	drawEars(figure, [x, y], moment);
	figure.draw(ball(x, y, 8.4, 6.8, "abb"));
	figure.draw(
		flat(
			mirrored(
				[x, y],
				[
					[0, 20],
					[3, 14],
					[7, 16],
					[7, 9],
					[11, 8],
					[7, 3],
					[3, 4],
					[0, -4],
				],
			),
			"c",
		),
	);
}

/** It from the side: the back bent, the head ahead of the chest, and one arm on each side of it. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, thrust } = moment;
	let push = isHurt ? -3 : thrust * 3;
	let rise = isHurt ? 0 : Math.max(0, -thrust) * 3;
	let hip: Point = [FEET[0] - 3 + push * 0.5, FEET[1] - 13 + sink];
	let chest: Point = [FEET[0] + push, FEET[1] - 23 + sink - rise + (isTired ? 2 : 0)];
	let head: Point = [chest[0] + 8 - rise, chest[1] - 6 - rise + (isTired ? 4 : 0)];
	drawTail(figure, hip, moment);
	drawArm(figure, [chest[0] + 3, chest[1] + 1], -1, moment);
	drawLegs(figure, hip, moment);
	drawTrunk(figure, chest, hip, moment);
	drawSideMane(figure, head, chest, moment);
	let isUp = thrust < 0 && !isHurt;
	if (isUp) drawArm(figure, [chest[0] - 1, chest[1] + 1], 1, moment);
	figure.head([head[0] - 3, head[1] + 4], () => drawSideHead(figure, head, moment));
	if (!isUp) drawArm(figure, [chest[0] - 1, chest[1] + 1], 1, moment);
}

/** It from the front or from behind. */
function drawFacing(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let isBack = view === "up";
	let rise = isHurt ? 0 : Math.max(0, -thrust) * 3;
	let [x, y] = [FEET[0], FEET[1] - 23 + sink - rise + (isTired ? 2 : 0)];
	let hip: Point = [x, FEET[1] - 13 + sink];
	let low = isBack ? 0 : Math.max(0, thrust) * 2;
	let head: Point = [x, y - 6 + low + (isTired ? 4 : 0)];
	let arms = (): void => {
		for (let side of [-1, 1]) drawArm(figure, [x + side * 11, y - 1], side, moment);
	};
	let isAhead = isBack && thrust !== 0;
	if (!isBack) drawTail(figure, hip, moment);
	if (isAhead) arms();
	drawLegs(figure, hip, moment);
	drawTrunk(figure, [x, y], hip, moment);
	if (isBack) drawTail(figure, hip, moment);
	drawMane(figure, head, moment);
	if (!isAhead) arms();
	figure.head([x, head[1] + 6], () =>
		isBack ? drawBackHead(figure, head, moment) : drawFrontHead(figure, head, moment),
	);
}

/** Draws it in a moment. */
function drawWerewolf(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	if (moment.view === "side") drawSide(figure, moment);
	else drawFacing(figure, moment);
	return figure;
}

/** The Werewolf. */
export const WEREWOLF: StyleCreature = {
	phases: 2,
	head: 36,
	drawing: {
		...SIZE,
		feet: FEET,
		shadow: 1.5,
		rest: "side",
		draw: drawWerewolf,
		palettes: coatsOf({
			a: "#b0948c",
			b: "#786060",
			c: "#40303c",
			d: "#7ca868",
			e: "#4c7850",
			f: "#2c4c3c",
			m: "#f4e8d8",
			M: "#c0a898",
			r: "#a83048",
			w: "#ffffff",
			x: "#ffc830",
		}),
	},
};
