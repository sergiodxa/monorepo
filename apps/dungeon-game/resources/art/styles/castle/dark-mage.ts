/**
 * The Dark Mage: a plum hood that falls back in a long point, two lights where a face should be, and a staff whose
 * crystal leaves a trail in the air when it draws a circle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import {
	ball,
	choose,
	Figure,
	flat,
	limb,
	pixels,
	reach,
	rod,
	shaped,
} from "../../creatures/figure";

/** The size of its picture and the place of its feet. */
const SIZE = { width: 56, height: 50 } as const;
const FEET: Point = [28, 43];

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

/** The way an elbow bends: behind the body from the side, and away from it otherwise. */
function bendOf(from: Point, to: Point, side: number, isSide: boolean): number {
	if (isSide) return 1;
	return to[1] < from[1] ? side : -side;
}

/** The place of a shoulder: to each side of the chest, or in the middle of it from the side. */
function shoulderOf(moment: Moment, side: number, tall: number, wide: number): Point {
	let { isHurt, sink, thrust, view } = moment;
	let isSide = view === "side";
	let push = isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0;
	return [FEET[0] + push + (isSide ? 0 : side * wide), FEET[1] + sink - tall];
}

/** The peak of the hood, stiff and bent back like a thorn, which hangs a little when it is hurt. */
function drawPeak(figure: Figure, [x, y]: Point, { isHurt, view }: Moment): void {
	let fall = isHurt ? 4 : 0;
	let back = choose(3, [view === "side", -8], [view === "up", -3]);
	let tip: Point = [x + back, y - 13 + fall];
	figure.draw(
		flat([[x - 6, y - 2], [x - 4.6, y - 6], tip, [x + 5, y - 4], [x + 6, y]], "b"),
		flat([[x - 6, y - 2], [x - 4.6, y - 6], tip, [x - 1, y - 5]], "a"),
	);
}

/** The cloth over the shoulders that the hood grows from, with its silver edge. */
function drawMantle(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let low = view === "up" ? 12 : 9.6;
	figure.draw(
		flat(
			[
				[x - 5, y + 3],
				[x + 5, y + 3],
				[x + 8.4, y + 8.6],
				[x, y + low],
				[x - 8.4, y + 8.6],
			],
			"b",
		),
		flat(
			[
				[x + 1, y + 3],
				[x + 5, y + 3],
				[x + 8.4, y + 8.6],
				[x + 1, y + low],
			],
			"c",
		),
	);
	figure.mark(
		limb(
			[
				[x - 8, y + 8],
				[x, y + low - 0.8],
				[x + 8, y + 8],
			],
			0.7,
			0.7,
			"e",
		),
	);
}

/** The two lights in the dark of the hood, which go down when it is spent and out when it is hurt. */
function drawLights(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let light = choose(["x", "x"], [isHurt, ["q"]], [isTired, ["x"]], [thrust < 0, ["x", "w", "x"]]);
	let top = Math.round(y) + (isTired ? 1 : 0);
	let places = view === "side" ? [x + 1, x + 4] : [x - 3, x + 2];
	for (let at of places) figure.mark(pixels(light, Math.round(at), top));
}

/** The hood: a silver edge around nothing but shade. */
function drawHood(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	drawMantle(figure, [x, y], moment);
	figure.draw(ball(x, y, 7, 7, "abc"));
	drawPeak(figure, [x, y], moment);
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x - 1, y - 6],
					[x + 0.6, y],
					[x, y + 6],
				],
				0.7,
				0.7,
				"c",
			),
		);
		return;
	}
	let front = view === "side" ? 2.6 : 0;
	let wide = view === "side" ? 4 : 4.9;
	figure.mark(
		ball(x + front, y + 1.6, wide + 0.9, 5.5, "ef"),
		ball(x + front + (view === "side" ? 0.6 : 0), y + 2, wide, 4.6, "k"),
	);
	drawLights(figure, [x + front, y + 1], moment);
}

/** The robe: heavy folds to the floor, a silver hem and a clasp. */
function drawRobe(figure: Figure, [x, y]: Point, { frame, step, view }: Moment): void {
	let floor = FEET[1] - 0.5;
	let wave = frame % 2 === 0 ? 0.6 : 0;
	let right: Point = [x + 9 + step, floor - 1];
	let left: Point = [x - 9 + step, floor - 1];
	let fold: Point = [x + 5, floor + wave];
	figure.draw(
		flat(
			[
				[x - 5, y - 5],
				[x + 5, y - 5],
				right,
				fold,
				[x + 1, floor - 1],
				[x - 4, floor + 0.6 - wave],
				left,
			],
			"b",
		),
		flat([[x - 5, y - 5], [x - 1, y - 5], [x - 5, floor - 1], left], "a"),
		flat([[x + 2, y - 5], [x + 5, y - 5], right, fold], "c"),
	);
	figure.mark(
		limb(
			[
				[left[0], floor - 2],
				[x, floor - 3],
				[right[0], floor - 2],
			],
			0.7,
			0.7,
			"e",
		),
	);
	if (view === "up") return;
	let front = view === "side" ? 3 : 0;
	figure.mark(
		limb(
			[
				[x + front, y - 4],
				[x + front, floor - 3],
			],
			0.6,
			0.6,
			"e",
		),
		pixels(["dqd", ".d."], Math.round(x + front - 1.5), Math.round(y - 4)),
	);
}

/** The circle its crystal draws, half done at first and closed once the bolts are about to leave. */
function drawCircle(figure: Figure, [x, y]: Point, frame: number): void {
	let turns = frame === 0 ? 7 : 12;
	let ring = Array.from({ length: turns + 1 }, (_, index) => reach([x, y], index * 30, 7.4));
	figure.mark(limb(ring, 1.4, 1.4, "Q"), limb(ring, 0.7, 0.7, "q"));
	if (frame === 0) return;
	for (let turn of [0, 120, 240]) {
		let at = reach([x, y], turn, 7.4);
		figure.mark(ball(at[0], at[1], 1.3, 1.3, "w"));
	}
	figure.mark(ball(x, y, 2.6, 2.6, "Q"), ball(x, y, 1.4, 1.4, "q"));
}

/** The staff: two prongs of silver that hold a dark crystal. */
function drawStaff(figure: Figure, hand: Point, angle: number, moment: Moment): void {
	let { frame, isHurt, pose, thrust, view } = moment;
	if (pose === "fall" && frame === 1) return;
	figure.draw(rod(hand, angle, -11, 9, 1, "tT"));
	let top = reach(hand, angle, 13);
	let prongs = [-1, 1].map((side) =>
		limb(
			[
				reach(hand, angle, 8),
				reach(top, angle + 90 * side, 3.4),
				reach(top, angle + 40 * side, 4.4),
			],
			0.9,
			0.6,
			"de",
		),
	);
	figure.draw(...prongs);
	let isLit = thrust > 0 && !isHurt;
	if (isLit) figure.mark(ball(top[0], top[1], 5.4, 5.4, "Q"));
	figure.draw(
		flat(
			[
				reach(top, angle, 5),
				reach(top, angle + 90, 2.6),
				reach(top, angle + 180, 4),
				reach(top, angle - 90, 2.6),
			],
			isLit ? "q" : "p",
		),
	);
	figure.mark(ball(top[0] - 0.7, top[1] - 0.8, 0.9, 1.4, isLit ? "w" : "q"));
	if (thrust < 0 && !isHurt)
		drawCircle(figure, [top[0] + (view === "down" ? -6 : 6), top[1] + 4], frame);
}

/** An arm in its robe: narrow at the elbow, and then as wide as a bell, with the hand in the dark of it. */
function drawSleeve(figure: Figure, side: number, hand: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let from = shoulderOf(moment, side, 10.6, 6.2);
	let to: Point = [hand[0], hand[1] + 2.6];
	let joints = jointsOf(from, to, bendOf(from, to, side, isSide) * 2);
	let [elbow, end] = [joints[2]!, joints[4]!];
	let angle = (Math.atan2(end[0] - elbow[0], elbow[1] - end[1]) * 180) / Math.PI;
	let low = Math.sin((angle * Math.PI) / 180) >= 0 ? 1 : -1;
	figure.draw(
		flat(
			around(end, angle, [
				[-0.6, -2],
				[2.6, -2.8],
				[4.6, -1.6],
				[4.6, 1.8],
				[2.4, 2.8],
				[-0.6, 2],
			]),
			"s",
		),
	);
	figure.draw(
		shaped(joints.slice(0, 4), [2.6, 2.8, 1.8, 2.4], "abc"),
		flat(
			around(end, angle, [
				[-4, low * -1.6],
				[1, low * -3],
				[0.4, low * 5.6],
				[-4, low * 1.6],
			]),
			"b",
		),
		flat(
			around(end, angle, [
				[-0.4, low * -2.9],
				[1, low * -3],
				[0.4, low * 5.6],
				[-1.2, low * 5],
			]),
			"e",
		),
	);
}

const BUILD: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 4, width: 1.8, apart: 3, tones: "k", foot: "k" },
	torso: { width: 6, height: 6, tones: "abc" },
	arm: { length: 7.6, width: -0.351, tones: "b", hand: "b" },
	shoulders: 5.2,
	neck: 4.6,
	style: "cast",
	clothes: drawRobe,
	head: drawHood,
	held: (figure, hand, angle, moment) => {
		drawStaff(figure, [hand[0], hand[1] + 2.6], angle, moment);
		drawSleeve(figure, moment.view === "up" ? 1 : -1, hand, moment);
	},
	other: (figure, hand, _angle, moment) =>
		drawSleeve(figure, moment.view === "up" ? -1 : 1, hand, moment),
};

/** The Dark Mage. */
export const DARK_MAGE: StyleCreature = {
	head: 31,
	drawing: {
		...SIZE,
		feet: FEET,
		shadow: 1,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(SIZE.width, SIZE.height), BUILD, moment),
		palettes: coatsOf({
			a: "#94508c",
			b: "#602c64",
			c: "#381a44",
			d: "#f4f4fc",
			e: "#a8acc4",
			f: "#646884",
			k: "#140c20",
			s: "#c4b8d4",
			S: "#807498",
			t: "#6c5c74",
			T: "#3c3048",
			p: "#5c3cb0",
			q: "#e0a0ff",
			Q: "#9048e0",
			x: "#fff08c",
		}),
	},
};
