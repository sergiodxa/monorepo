/**
 * The Headless Rider: a suit of armor with mist where a head should be, in one great cape on a dark horse. Its head
 * is an iron lantern with a face cut in it, which it holds up to see and throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { Grid } from "../../sprite";
import type { StyleCreature } from "../look";

import { writtenOf } from "../../bitmap";
import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

import { LANTERN_FACE } from "./headless-rider/lantern-face";

/** The size of its picture and the place of its feet. */
const SIZE = { width: 72, height: 72 } as const;
const FEET: Point = [36, 65];

/** The face of the lantern as the rider holds it, and the slits behind it, which are shorter. */
const FACE = writtenOf(LANTERN_FACE.frame("front")).grid;
const SLITS = writtenOf(LANTERN_FACE.frame("behind")).grid.slice(0, 5);

/** A small grid of keys that is asked only where it is, which keeps a large drawing quick. */
function spots(grid: Grid, x: number, y: number): Shape {
	let [left, top] = [Math.round(x), Math.round(y)];
	let box = { left, top, right: left + grid[0]!.length, bottom: top + grid.length };
	return Object.assign(pixels(grid, left, top), { box });
}

/** The lantern: an iron case with a roof and a ring, whose face is the light inside. */
function drawLantern(figure: Figure, [x, y]: Point, { isHurt, view }: Moment): void {
	let light = isHurt ? "l" : "y";
	figure.draw(ball(x, y - 9.6, 2.6, 2.6, "n"));
	figure.draw(
		flat(
			[
				[x - 6, y - 5],
				[x + 6, y - 5],
				[x + 7, y + 6],
				[x - 7, y + 6],
			],
			"N",
		),
		flat(
			[
				[x - 8, y - 4],
				[x - 3, y - 9],
				[x + 3, y - 9],
				[x + 8, y - 4],
			],
			"m",
		),
		flat(
			[
				[x + 1, y - 9],
				[x + 3, y - 9],
				[x + 8, y - 4],
				[x + 3, y - 4],
			],
			"n",
		),
	);
	let face = view === "up" ? SLITS : FACE;
	figure.mark(
		spots(
			face.map((row) => row.replaceAll("y", light)),
			x - 4.5 + (view === "side" ? 1 : 0),
			y - 2.6,
		),
	);
}

/** The empty collar, and the mist that rises out of it. */
function drawCollar(figure: Figure, [x, y]: Point, { frame, view }: Moment): void {
	let sway = frame % 2 === 0 ? 1 : -1;
	figure.head([x, y], () => {
		figure.mark(
			limb(
				curve([
					[x, y],
					[x - sway * 1.6, y - 5],
					[x + sway * 1.6, y - 10],
				]),
				4,
				1.4,
				"v",
			),
		);
	});
	figure.draw(ball(x, y + 1, 5.6, 2.8, "mn"));
	if (view !== "up") figure.mark(ball(x, y + 0.6, 3.8, 1.4, "o"));
}

/** The chest of the rider, plain as a barrel, with a round plate on each shoulder. */
function drawRider(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	figure.draw(ball(x, y, isSide ? 6.6 : 7.6, 7.6, "mnN"));
	for (let side of isSide ? [] : [-1, 1])
		figure.draw(ball(x + side * 8, y - 3.4, 4.4, 3.8, side < 0 ? "mnN" : "nN"));
	drawCollar(figure, [x, y - 7.6], moment);
}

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

/** A gauntlet: a wide cuff and a closed fist with its thumb, or three open fingers while the lantern is away. */
function drawGauntlet(
	figure: Figure,
	at: Point,
	angle: number,
	thumb: number,
	isOpen: boolean,
): void {
	if (isOpen)
		for (let across of [-1, 0, 1])
			figure.draw(
				flat(
					around(at, angle, [
						[3, across * 2.2 - 1.3],
						[8, across * 4.4 - 0.9],
						[8, across * 4.4 + 0.9],
						[3, across * 2.2 + 1.3],
					]),
					"m",
				),
			);
	figure.draw(
		flat(
			around(at, angle, [
				[0, thumb],
				[1.4, thumb * 5],
				[3.6, thumb * 4],
				[3, thumb],
			]),
			"n",
		),
		flat(
			around(at, angle, [
				[0, -2.8],
				[4.4, -3.2],
				[5, -2],
				[5, 2],
				[4.4, 3.2],
				[0, 2.8],
			]),
			"m",
		),
	);
	figure.draw(
		flat(
			around(at, angle, [
				[-3.4, -2.2],
				[0.6, -4],
				[0.6, 4],
				[-3.4, 2.2],
			]),
			"n",
		),
	);
}

/** An arm with the lantern at its end: thick at the shoulder, bent and thin at the elbow, and an open hand without it. */
function drawArm(figure: Figure, shoulder: Point, hand: Point, moment: Moment): void {
	let isOver = moment.thrust < 0 || hand[1] < shoulder[1];
	let way = hand[0] < shoulder[0] ? -1 : 1;
	let hold = (): void => {
		let at: Point = [hand[0], hand[1] + (isOver ? -8 : 11)];
		figure.head(hand, () => drawLantern(figure, at, moment));
	};
	if (!moment.isBare && !isOver) hold();
	let joints = jointsOf(shoulder, hand, way * 3);
	figure.draw(shaped(joints, [3.6, 3.6, 2, 3.3, 2], "mnN"));
	if (!moment.isBare && isOver) hold();
	let grip: Point = [hand[0], hand[1] + (isOver ? 3 : -3)];
	drawGauntlet(figure, grip, isOver ? 0 : 180, isOver ? -way : way, moment.isBare);
}

/** A leg of the horse: a full haunch or shoulder, a thin joint, and a wide pale hoof; the hocks behind bend back. */
function drawLeg(figure: Figure, hip: Point, foot: Point, bend: number, tones: string): void {
	let isRear = bend < -1;
	let on = (share: number, out: number): Point => [
		hip[0] + (foot[0] - hip[0]) * share + out,
		hip[1] + (foot[1] - 3 - hip[1]) * share,
	];
	let joints = isRear
		? [hip, on(0.3, 1.4), on(0.6, -3), on(0.86, -0.6), on(1, 0)]
		: [hip, on(0.3, bend * 0.6), on(0.58, bend), on(0.8, bend * 0.3), on(1, 0)];
	figure.draw(shaped(joints, isRear ? [6.4, 5.2, 2.4, 1.9, 2.2] : [5, 4.2, 2.7, 1.9, 2.2], tones));
	figure.draw(
		flat(
			[
				[foot[0] - 2.4, foot[1] - 4],
				[foot[0] + 2.4, foot[1] - 4],
				[foot[0] + 4.8, foot[1]],
				[foot[0] - 3.8, foot[1]],
			],
			"V",
		),
	);
}

/** The head of the horse from the side: as large as the rider's chest, with one burning eye. */
function drawHorseHead(figure: Figure, [x, y]: Point, { isHurt, isTired }: Moment): void {
	let nose = isTired ? 10 : 6;
	figure.draw(
		flat(
			[
				[x - 5, y - 3],
				[x - 3, y - 13],
				[x + 2, y - 5],
			],
			"h",
		),
		ball(x, y, 7.4, 7, "hgH"),
		limb(
			[
				[x + 1, y + 1],
				[x + 11, y + nose],
			],
			6,
			4.6,
			"hgH",
		),
	);
	figure.mark(
		spots(isHurt ? ["ooo"] : ["xxx", ".xx"], x + 1, y - 1),
		spots(["oo"], x + 12, y + nose - 1),
	);
}

/** The mane or the tail: a few thick locks as pale as the mist. */
function drawMane(figure: Figure, places: ReadonlyArray<Point>, from: number, to: number): void {
	let last = places.length - 1;
	let radii = places.map((_, index) => {
		let share = index / last;
		return (
			from + (to - from) * share + Math.sin(share * Math.PI) * 1.4 - (index === last ? 1.6 : 0)
		);
	});
	figure.draw(shaped(places, radii, "vV"));
}

/** The cape from the side, which falls over the back of the horse and flies behind it as it runs. */
function drawSideCape(figure: Figure, [x, y]: Point, run: number, sway: number): void {
	let [end, low] = [x - 15 - run * 8 + sway, y + 17 - run * 9];
	figure.draw(
		flat(
			[
				[x + 3, y - 7],
				[x - 5, y - 7],
				[end, low - 3],
				[end + 3, low + 3],
				[end + 7, low],
				[end + 11, low + 4],
				[x + 3, y + 9],
			],
			"b",
		),
		flat(
			[
				[x - 1, y - 7],
				[x - 5, y - 7],
				[end, low - 3],
				[end + 3, low + 3],
			],
			"a",
		),
	);
}

/** The body of the horse from the side with its near legs. */
function drawHorseBody(figure: Figure, [x, y]: Point, rise: number): void {
	figure.draw(
		ball(x - 7, y, 9.4, 8.6, "hgH"),
		ball(x + 6, y - rise * 0.7, 9.4, 8.8, "hgH"),
		limb(
			[
				[x - 7, y],
				[x + 6, y - rise * 0.7],
			],
			8,
			8,
			"hgH",
		),
	);
}

/** The rider's boot of iron, with a heel and as long a toe as it is given. */
function drawBoot(figure: Figure, [x, y]: Point, toe: number): void {
	figure.draw(
		flat(
			[
				[x - 2.6, y - 4.4],
				[x + 2.4, y - 4.4],
				[x + toe, y - 1.6],
				[x + toe, y],
				[x - 3, y],
			],
			"n",
		),
	);
}

/** The place of the hand with the lantern from the side. */
function sideHandFrom([x, y]: Point, { isHurt, isTired, thrust }: Moment): Point {
	return choose<Point>(
		[x + 16, y - 9],
		[isHurt, [x + 14, y - 4]],
		[isTired, [x + 10, y + 5]],
		[thrust < 0, [x - 9, y - 9]],
		[thrust > 0, [x + 18 + thrust * 2, y - 7]],
	);
}

/** The rider and the horse from the side. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let rise = Math.max(0, -thrust) * (isHurt ? 0 : 7);
	let run = Math.max(0, thrust);
	let [x, y] = [32 + run * 2 - (isHurt ? 2 : 0), 47 + sink - run * 2];
	let floor = FEET[1];
	drawLeg(figure, [x - 7, y + 4], [x - 8 - step * 4 - run * 7, floor - run * 3], -2, "H");
	drawLeg(
		figure,
		[x + 9, y + 3 - rise],
		[x + 11 + step * 4 + run * 11 + rise, floor - run * 7 - rise * 1.7],
		1 + rise * 0.6,
		"H",
	);
	drawMane(
		figure,
		curve([
			[x - 14, y - 3],
			[x - 20 - run * 3, y - 2 + run * 2],
			[x - 22 - run * 5, y + 9 - run * 8],
		]),
		3.6,
		2.4,
	);
	let head: Point = [x + 19 + run * 4 - rise * 0.6, y - 14 - rise + run * 3 + (isTired ? 10 : 0)];
	figure.draw(
		shaped(
			[
				[x + 7, y - 1 - rise * 0.7],
				[x + 13, y - 7 - rise + (isTired ? 4 : 0)],
				[head[0] - 2, head[1] + 1],
			],
			[9, 6.4, 5],
			"hgH",
		),
	);
	drawHorseBody(figure, [x, y], rise);
	drawLeg(figure, [x - 10, y + 6], [x - 11 + step * 4 - run * 9, floor - run * 2], -2, "hgH");
	drawLeg(
		figure,
		[x + 7, y + 6 - rise],
		[x + 7 - step * 4 + run * 9 + rise * 1.4, floor - run * 5 - rise * 2.2],
		1 + rise * 0.8,
		"hgH",
	);
	drawMane(
		figure,
		[
			[head[0] - 3, head[1] - 6],
			[head[0] - 8 - run * 2, head[1] - 1],
			[x + 9 - run * 2, y - 6 - rise],
		],
		3,
		4,
	);
	figure.head([head[0] - 3, head[1] + 4], () => drawHorseHead(figure, head, moment));
	let chest: Point = [x - 1 + run * 3 - rise * 0.5, y - 15 - rise * 0.3 + (isTired ? 2 : 0)];
	drawSideCape(figure, chest, run, step);
	figure.draw(
		shaped(
			[
				[chest[0], chest[1] + 7],
				[chest[0] + 4, chest[1] + 9],
				[chest[0] + 7, chest[1] + 13],
				[chest[0] + 4, chest[1] + 17],
				[chest[0] + 3, chest[1] + 20],
			],
			[4.4, 4.2, 2.6, 3.2, 2],
			"mnN",
		),
	);
	drawBoot(figure, [chest[0] + 3, chest[1] + 23.6], 5.4);
	drawRider(figure, chest, moment);
	drawArm(figure, [chest[0], chest[1] - 3], sideHandFrom(chest, moment), moment);
}

/** The four legs from the front or from behind, the far ones in the shade. */
function drawPillars(figure: Figure, x: number, y: number, { step, thrust, view }: Moment): void {
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 5, y + 6],
			[x + side * 4, FEET[1] - 2 - Math.max(0, -step * side) * 2],
			0,
			"H",
		);
	let rear = view === "down" ? Math.max(0, -thrust) * 7 : 0;
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 7, y + 4],
			[
				x + side * (8 + Math.max(0, thrust) * 2),
				FEET[1] - Math.max(0, step * side) * 2.4 - rear - (side > 0 ? rear * 0.4 : 0),
			],
			side * (rear * 0.2),
			"hgH",
		);
}

/** The face of the horse from the front: long and heavy, with two burning eyes. */
function drawHorseFace(figure: Figure, [x, y]: Point, { isHurt }: Moment): void {
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 1.6, y - 4],
					[x + side * 7.4, y - 13],
					[x + side * 8, y - 1],
				],
				side < 0 ? "h" : "H",
			),
		);
	figure.draw(
		ball(x, y, 8.4, 7, "hgH"),
		limb(
			[
				[x, y + 2],
				[x, y + 9],
			],
			6.6,
			6.4,
			"hgH",
		),
	);
	let [left, right] = isHurt
		? [["ooo"], ["ooo"]]
		: [
				["xx.", "xxx", ".xx"],
				[".xx", "xxx", "xx."],
			];
	figure.mark(
		spots(left, x - 7, y - 1),
		spots(right, x + 4, y - 1),
		spots(["oo..oo"], x - 3, y + 10),
	);
	drawMane(
		figure,
		[
			[x - 1, y - 7],
			[x + 1, y - 2],
		],
		3,
		1.6,
	);
}

/** Where the hand with the lantern is, from the shoulder on its side. */
function handFrom([x, y]: Point, way: number, { isHurt, isTired, thrust, view }: Moment): Point {
	return choose<Point>(
		[x + way * 8, y - 2],
		[isHurt, [x + way * 9, y + 3]],
		[isTired, [x + way * 6, y + 7]],
		[thrust < 0, [x + way * 8, y - 6 + thrust * 2]],
		[thrust > 0, view === "up" ? [x + way * 3, y - 6] : [x - way * 2, y + 6 + thrust * 2]],
	);
}

/** Them from the front: the horse's face under the rider, and the cape open behind both. */
function drawDown(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let rear = isHurt ? 0 : Math.max(0, -thrust) * 3;
	let [x, y] = [FEET[0], 45 + sink - rear];
	let chest: Point = [x, y - 16 + (isTired ? 2 : 0)];
	figure.draw(
		flat(
			[
				[x - 9, chest[1] - 7],
				[x + 9, chest[1] - 7],
				[x + 22 + step, y + 5],
				[x + 17 + step, y + 4],
				[x + 13, y + 9],
				[x - 13, y + 9],
				[x - 17 + step, y + 4],
				[x - 22 + step, y + 5],
			],
			"b",
		),
		flat(
			[
				[x - 9, chest[1] - 7],
				[x - 4, chest[1] - 7],
				[x - 13, y + 9],
				[x - 17 + step, y + 4],
				[x - 22 + step, y + 5],
			],
			"a",
		),
	);
	drawPillars(figure, x, y, moment);
	figure.draw(ball(x, y + 1, 11, 9.4, "hgH"));
	for (let side of [-1, 1]) {
		figure.draw(
			shaped(
				[
					[x + side * 6, chest[1] + 7],
					[x + side * 10, chest[1] + 9],
					[x + side * 13, y - 3],
					[x + side * 12.4, y + 1],
					[x + side * 11.4, y + 5],
				],
				[3.8, 4, 2.6, 3.2, 2],
				side < 0 ? "mnN" : "nN",
			),
		);
		drawBoot(figure, [x + side * 11.4, y + 9], 3);
	}
	drawRider(figure, chest, moment);
	let head: Point = [x, y - 1 + Math.max(0, thrust) * 3 + (isTired ? 5 : 0)];
	figure.head([x, y - 5], () => drawHorseFace(figure, head, moment));
	figure.draw(
		shaped(
			[
				[x + 8, chest[1] - 2],
				[x + 11, chest[1] + 1],
				[x + 11.4, chest[1] + 4.4],
				[x + 8, chest[1] + 7],
				[x + 6, chest[1] + 8],
			],
			[3.4, 3.4, 2, 3, 2],
			"nN",
		),
	);
	drawGauntlet(figure, [x + 5.4, chest[1] + 8.4], -90, 1, false);
	let shoulder: Point = [x - 8, chest[1] - 3];
	drawArm(figure, shoulder, handFrom(shoulder, -1, moment), moment);
}

/** The cape from behind, one wide sheet from the collar to the back of the horse. */
function drawBackCape(figure: Figure, [x, y]: Point, wave: number): void {
	figure.draw(
		flat(
			[
				[x - 6, y - 6],
				[x + 6, y - 6],
				[x + 14 + wave, y + 15],
				[x + 8 + wave, y + 13],
				[x + 3 + wave, y + 18],
				[x - 3 + wave, y + 14],
				[x - 8 + wave, y + 18],
				[x - 14 + wave, y + 14],
			],
			"b",
		),
		flat(
			[
				[x - 6, y - 6],
				[x - 1, y - 6],
				[x - 8 + wave, y + 18],
				[x - 14 + wave, y + 14],
			],
			"a",
		),
		flat(
			[
				[x + 3, y - 6],
				[x + 6, y - 6],
				[x + 14 + wave, y + 15],
				[x + 8 + wave, y + 13],
			],
			"c",
		),
	);
}

/** Them from behind: the cape over the back of the horse, and its tail. */
function drawUp(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let run = Math.max(0, thrust);
	let [x, y] = [FEET[0], 45 + sink - run * 2];
	let chest: Point = [x, y - 16 + (isTired ? 2 : 0)];
	let shoulder: Point = [x + 8, chest[1] - 3];
	let drawLit = (): void => drawArm(figure, shoulder, handFrom(shoulder, 1, moment), moment);
	if (run > 0) drawLit();
	drawPillars(figure, x, y, moment);
	figure.draw(ball(x, y + 2, 12, 10, "hgH"));
	drawMane(
		figure,
		curve([
			[x, y + 1],
			[x + step * 2, y + 9],
			[x + step * 3 + 1, y + 16 - run * 4],
		]),
		4,
		3,
	);
	drawRider(figure, chest, moment);
	drawBackCape(figure, chest, step + run * 1.6);
	drawCollar(figure, [x, chest[1] - 7.6], moment);
	if (run === 0) drawLit();
}

/** The rider thrown off, on its cape, with the mist leaving the collar. */
function drawThrown(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x - 6, y - 5],
				[x + 8, y - 6],
				[x + 18, y - 1],
				[x + 14, y + 2],
				[x + 18, y + 6],
				[x - 6, y + 5],
			],
			"b",
		),
	);
	figure.head([x - 5, y], () => {
		figure.mark(
			limb(
				curve([
					[x - 6, y],
					[x - 10, y - 3],
					[x - 11, y - 9],
				]),
				3.4,
				1.2,
				"v",
			),
		);
	});
	figure.draw(ball(x, y, 7.6, 6, "mnN"), ball(x - 6.6, y, 2.8, 4.8, "mn"));
	figure.mark(ball(x - 7.2, y, 1.4, 3, "o"));
}

/** Them on the floor: the horse on its side, its rider before it, and the lantern gone out. */
function drawFallen(figure: Figure, moment: Moment): void {
	let still: Moment = { ...moment, isTired: false, isHurt: true, thrust: 0 };
	let x = FEET[0] + 2;
	drawLeg(figure, [x + 5, 54], [x + 11, 67], 2, "H");
	drawMane(
		figure,
		curve([
			[x - 13, 50],
			[x - 20, 48],
			[x - 26, 53],
		]),
		3.6,
		2.4,
	);
	let head: Point = [x + 18, 52];
	figure.draw(shaped([[x + 7, 48], [x + 13, 49], head], [9, 6.6, 5], "hgH"));
	drawHorseBody(figure, [x, 47], 0);
	drawMane(
		figure,
		[
			[x + 5, 40],
			[x + 14, 45],
		],
		4,
		3,
	);
	figure.head([x + 15, 55], () => drawHorseHead(figure, head, still));
	drawThrown(figure, [x - 6, 60]);
	if (!moment.isBare) figure.head([x - 22, 64], () => drawLantern(figure, [x - 23, 60], still));
}

/** Draws them in a moment. */
function drawHeadlessRider(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	let isDown = moment.pose === "fall" && moment.frame === 1;
	let draw = isDown ? drawFallen : { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	draw(figure, moment);
	return figure;
}

/** The Headless Rider. */
export const HEADLESS_RIDER: StyleCreature = {
	isBared: true,
	head: 50,
	thrown: { "lantern-head": "castle/headless-rider-lantern" },
	drawing: {
		...SIZE,
		feet: FEET,
		shadow: 1.7,
		rest: null,
		draw: drawHeadlessRider,
		palettes: coatsOf({
			a: "#38b8b0",
			b: "#1c8090",
			c: "#145068",
			h: "#a86c7c",
			g: "#74445c",
			H: "#442c48",
			m: "#98a4c4",
			n: "#5c6890",
			N: "#363c60",
			v: "#dcf0fc",
			V: "#90a8c8",
			y: "#e4ff60",
			l: "#68784c",
			x: "#e4ff60",
		}),
	},
};
