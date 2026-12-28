/**
 * The Ogre: a belly with legs under a plain tunic, a big bald head with a jaw that sticks out, and a knot of hair. It walks
 * with a whole tree trunk in its hand, and needs both to lift it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";

/** The size of its drawing, its middle and the line of its feet. */
const SIZE = { width: 80, height: 86 } as const;
const MIDDLE = 40;
const FLOOR = 80;

/** Where the trunk starts and where its thick end is. */
interface Trunk {
	from: Point;
	to: Point;
}

/** Whether both hands have the trunk over its head. */
function isLifting({ isHurt, thrust }: Moment): boolean {
	return thrust < 0 && !isHurt;
}

/** Where the trunk is, from the shoulders of its owner. */
function trunkOf([x, y]: Point, moment: Moment): Trunk {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	if (isLifting(moment)) {
		let up = y - 27 + thrust * 2;
		return isSide
			? { from: [x + 14, up - 1], to: [x - 18, up - 5] }
			: { from: [x + 20, up + 1], to: [x - 20, up - 3] };
	}
	if (thrust > 0) {
		if (isSide)
			return { from: [x + 10, y + 12 - thrust * 2], to: [x + 33 + thrust, y + 6 + thrust * 19] };
		return view === "up"
			? { from: [x + 2, y], to: [x + 14, y - 20 - thrust * 5] }
			: { from: [x + 20, y + 20 + thrust * 10], to: [x - 20, y + 23 + thrust * 9] };
	}
	let way = view === "up" ? 1 : -1;
	let hand: Point = isSide ? [x + 15, y + 18] : [x + way * 19, y + 16];
	let lean = choose(
		isSide ? 50 : way * 14,
		[isTired, isSide ? 74 : way * 26],
		[isHurt, isSide ? 34 : way * 30],
	);
	return {
		from: reach(hand, lean + 180, isTired ? 2 : 10),
		to: reach(hand, lean, isTired ? 17 : 20),
	};
}

/** The trunk: bark, the pale heart where it was cut, a stump of a branch and its last leaves. */
function drawTrunk(figure: Figure, { from, to }: Trunk): void {
	let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
	let long = Math.hypot(dx, dy);
	let at = (along: number, across: number): Point => [
		from[0] + dx * along - (dy / long) * across,
		from[1] + dy * along + (dx / long) * across,
	];
	figure.draw(limb([at(0.7, 3), at(0.62, 9)], 2.2, 1.8, "tT"));
	figure.draw(ball(...at(0.62, 9.4), 4, 3.4, "lL"));
	figure.draw(limb([from, to], 3.6, 5.8, "tTu"));
	figure.draw(ball(...to, 5, 5, "v"));
	figure.mark(ball(...to, 2.4, 2.4, "V"));
}

/** The place at a share of the way between two others. */
function between(from: Point, to: Point, share: number): Point {
	return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** A fist: a block of four fingers with the thumb across it. */
function drawFist(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x - 4.6, y - 4],
				[x + 3.6, y - 4.4],
				[x + 5.8, y - 1],
				[x + 5, y + 4],
				[x - 4.4, y + 4.4],
				[x - 6, y],
			],
			"b",
		),
		flat(
			[
				[x - 4.6, y - 4],
				[x + 3.6, y - 4.4],
				[x + 4.6, y - 2],
				[x - 5.4, y - 1],
			],
			"a",
		),
	);
	for (let across of [-2.6, 0.2, 3])
		figure.mark(
			limb(
				[
					[x + across, y + 1],
					[x + across, y + 3.6],
				],
				0.6,
				0.6,
				"c",
			),
		);
}

/** An arm: a great shoulder, a bent elbow, a forearm as thick as a leg and a rope around its wrist. */
function drawArm(figure: Figure, shoulder: Point, hand: Point, bend: number): void {
	let middle = between(shoulder, hand, 0.42);
	let elbow: Point = [middle[0] + bend, middle[1]];
	let wrist = between(elbow, hand, 0.8);
	let long = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]) || 1;
	let [dx, dy] = [((hand[0] - elbow[0]) / long) * 3.4, ((hand[1] - elbow[1]) / long) * 3.4];
	figure.draw(shaped([shoulder, elbow, between(elbow, hand, 0.4), wrist], [6.8, 3.8, 6, 3], "abc"));
	drawFist(figure, hand);
	figure.draw(
		limb(
			[
				[wrist[0] - dy, wrist[1] + dx],
				[wrist[0] + dy, wrist[1] - dx],
			],
			1.3,
			1.3,
			"vV",
		),
	);
}

/** Where its two hands are: on the trunk with both when it lifts or strikes, and with one otherwise. */
function handsOf([x, y]: Point, trunk: Trunk, moment: Moment): readonly [Point, Point] {
	let { isHurt, isTired, step, thrust, view } = moment;
	let isSide = view === "side";
	let { from, to } = trunk;
	let on = (share: number): Point => [
		from[0] + (to[0] - from[0]) * share,
		from[1] + (to[1] - from[1]) * share,
	];
	if (isLifting(moment)) {
		let [first, second] = [on(isSide ? 0.24 : 0.78), on(isSide ? 0.5 : 0.22)];
		return [
			[first[0], first[1] + 4],
			[second[0], second[1] + 4],
		];
	}
	if (thrust > 0) return isSide || view === "up" ? [on(0.04), on(0.26)] : [on(0.74), on(0.28)];
	let way = view === "up" ? 1 : -1;
	let grip: Point = isSide ? [x + 15, y + 18] : [x + way * 19, y + 16];
	let low = choose(18, [isTired, 24], [isHurt, 8]);
	let free: Point = isSide
		? [x - 4 - step * 3, y + 19]
		: [x - way * (isHurt ? 21 : 18), y + low + step];
	return way < 0 ? [grip, free] : [free, grip];
}

/** A bare foot, with its heel behind and its big toe before, turned one way. */
function drawFoot(figure: Figure, [x, y]: Point, way: number): void {
	let at = (across: number, down: number): Point => [x + across * way, y + down];
	figure.draw(
		flat([at(-3.6, -1.6), at(2, -2.4), at(6.4, 0), at(8, 1.6), at(7.6, 3.8), at(-4.4, 3.8)], "b"),
		flat([at(-3, -1.6), at(2, -2.4), at(6.4, 0), at(5, 1), at(-3, 0.6)], "a"),
	);
	figure.mark(
		limb([at(3.4, 2), at(3.4, 3.4)], 0.6, 0.6, "c"),
		limb([at(5.8, 2), at(5.8, 3.4)], 0.6, 0.6, "c"),
	);
}

/** Its legs, short under so much belly, with bare feet. */
function drawLegs(figure: Figure, { step, thrust, view }: Moment, hip: number): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let foot: Point = [
			MIDDLE +
				side * (isSide ? 4 : 9.4) +
				(isSide ? stride * 5 : 0) +
				side * Math.abs(thrust) * 1.4,
			FLOOR - 3 - Math.max(0, stride) * 2.4,
		];
		let thigh: Point = [MIDDLE + side * (isSide ? 2 : 8), hip];
		let way = isSide ? 1 : side;
		let knee: Point = [
			(thigh[0] + foot[0]) / 2 + way * 1.4,
			thigh[1] + (foot[1] - thigh[1]) * 0.45,
		];
		figure.draw(
			shaped([thigh, knee, [foot[0] - way * 0.8, foot[1] - 4], foot], [6.6, 4, 5, 3], "abc"),
		);
		drawFoot(figure, foot, way);
	}
}

/** Its belly in a plain tunic, with a rope for a belt. */
function drawTunic(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let isSide = view === "side";
	let front = isSide ? 3 : 0;
	let wide = isSide ? 14 : 17.6;
	figure.draw(
		ball(x + front, y + 1, wide, 13, "def"),
		flat(
			[
				[x - wide + 1 + front, y + 6],
				[x + wide - 1 + front, y + 6],
				[x + wide + front, y + 13],
				[x - wide + front, y + 13],
			],
			"e",
		),
	);
	figure.mark(
		limb(
			[
				[x - wide + 1.6 + front, y + 7],
				[x + front, y + 9],
				[x + wide - 1.6 + front, y + 7],
			],
			1.6,
			1.6,
			"v",
		),
	);
}

/** The jaw that sticks out past its face, with two big teeth that point up. */
function drawJaw(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust, view }: Moment,
	wide: number,
): void {
	let isOpen = thrust > 0 || isHurt || isTired;
	figure.draw(ball(x, y + (isOpen ? 2 : 0), wide, 5, "ab"));
	if (isOpen) figure.mark(ball(x, y - 1.6, wide - 3, 2, "o"));
	for (let side of view === "side" ? [1] : [-1, 1]) {
		let root = x + side * (wide - 3);
		figure.draw(
			flat(
				[
					[root - 2, y],
					[root + 2, y],
					[root + side * 0.6, y - 5],
				],
				"w",
			),
		);
	}
}

/** Its big bald head: ears, one brow, two dots for eyes and the knot of hair on top. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { step, view } = moment;
	let isSide = view === "side";
	let front = isSide ? 4 : 0;
	figure.draw(
		limb(
			[
				[x - front, y - 10],
				[x - front - 1, y - 14],
				[x - front - 5 + step, y - 16.6],
			],
			3,
			2,
			"hH",
		),
	);
	for (let side of isSide ? [] : [-1, 1])
		figure.draw(ball(x + side * 13.4, y - 0.4, 3.6, 3.8, "ab"));
	figure.draw(ball(x, y, 13, 11.4, "abc"));
	if (view === "up") return;
	if (isSide) figure.draw(ball(x - 4, y + 0.4, 3, 3.4, "ab"));
	drawGaze(figure, [x + front * 1.4, y - 1], moment);
	drawJaw(figure, [x + front * 1.2, y + 8], moment, isSide ? 9 : 11);
	figure.draw(ball(x + front * 2.6, y + 2.4, 2.4, 1.9, "ab"));
}

/** Two small eyes under one brow, lit as it strikes. */
function drawGaze(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust, view }: Moment): void {
	let isSide = view === "side";
	let isShut = isHurt || isTired;
	for (let side of isSide ? [0] : [-1, 1])
		figure.mark(
			pixels(
				isShut ? ["..", "oo"] : ["oo", "wo", "oo"],
				Math.round(x + side * 5.6 - 1),
				Math.round(y - 1.4),
			),
		);
	let frown = thrust < 0 ? 1 : 0;
	figure.mark(
		limb(
			[
				[x - (isSide ? 4 : 8.6), y - 3],
				[x, y - 2.6 + frown],
				[x + (isSide ? 6 : 8.6), y - 3],
			],
			1.2,
			1.1,
			"c",
		),
	);
}

/** Draws it in a moment. */
function drawOgre(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	let isSide = view === "side";
	let hit = Math.max(0, thrust);
	let x = MIDDLE + (isSide ? choose(thrust * 3, [isHurt, -3]) : 0);
	let middle: Point = [x, FLOOR - 27 + sink + hit * 2];
	let shoulders: Point = [x, middle[1] - 9];
	let trunk = trunkOf(shoulders, moment);
	let hands = handsOf(shoulders, trunk, moment);
	let isBehind = view === "up" && hit > 0;
	let drawHold = (side: number): void => {
		let shoulder: Point = [shoulders[0] + (isSide ? side * 2 : side * 14.6), shoulders[1]];
		drawArm(figure, shoulder, hands[side < 0 === isSide ? 1 : 0], isSide ? -4 : side * 4);
	};
	let drawFace = (): void => {
		let head: Point = [x + (isSide ? 5 : 0), middle[1] - 17 + (isTired ? 4 : 0) + hit * 2];
		figure.head([head[0], head[1] + 8], () => drawHead(figure, head, moment));
	};
	if (isBehind) {
		drawTrunk(figure, trunk);
		drawHold(-1);
		drawHold(1);
	}
	if (isSide) drawHold(-1);
	drawLegs(figure, moment, middle[1] + 11);
	drawTunic(figure, middle, moment);
	if (view === "up" && !isBehind) drawFace();
	if (!isBehind && !isLifting(moment)) drawTrunk(figure, trunk);
	if (isBehind) drawFace();
	else if (!isSide) for (let side of [-1, 1]) drawHold(side);
	if (isSide && isLifting(moment)) drawHold(1);
	if (view !== "up") drawFace();
	if (isSide && !isLifting(moment)) drawHold(1);
	if (isLifting(moment)) drawTrunk(figure, trunk);
	return figure;
}

/** The Ogre. */
export const OGRE: StyleCreature = {
	head: 61,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FLOOR],
		shadow: 2.1,
		rest: "back",
		draw: drawOgre,
		palettes: coatsOf({
			a: "#ffc868",
			b: "#dc8c3c",
			c: "#8c4c38",
			d: "#5cb4b0",
			e: "#348088",
			f: "#20505c",
			t: "#b87c50",
			T: "#804c38",
			u: "#502c30",
			v: "#ffe0a0",
			V: "#cc9860",
			l: "#a8d850",
			L: "#58903c",
			h: "#7c4438",
			H: "#48282c",
			x: "#fff4d0",
		}),
	},
};
