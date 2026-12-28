/**
 * The Skeleton Mage: one of the bones of the caves that remembers a spell. A tall collar opens under its big bare
 * skull, half a cape hangs from a shoulder, and four bones go around it, which are its shield and its wand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";

/** The size of its drawing and the place of its feet. */
const FRAME = { width: 60, height: 52 } as const;
const FEET: Point = [30, 45];

/** How many bones its ring has. */
const BONES = 4;

/** Where the ring is, how wide it opens, and how far around its bones have gone. */
interface Ring {
	middle: Point;
	wide: number;
	tall: number;
	turn: number;
}

/** A bone by its middle, its slope in turns, half of its length and its thickness, with two knuckles at each end. */
export function smallBone(
	[x, y]: Point,
	turn: number,
	half: number,
	tones: string,
	thick = 1,
): Shape[] {
	let [across, down] = [Math.cos(turn * Math.PI * 2), Math.sin(turn * Math.PI * 2)];
	let end = (way: number, side: number): Point => [
		x + across * half * way - down * side,
		y + down * half * way + across * side,
	];
	return [
		limb([end(-1, 0), end(1, 0)], 0.8 * thick, 0.8 * thick, tones),
		...[-1, 1].flatMap((way) =>
			[-0.8, 0.8].map((side) => {
				let [knobX, knobY] = end(way, side * thick);
				return ball(knobX, knobY, thick, thick, tones);
			}),
		),
	];
}

/** The ring of a moment: around its waist, up and wide as it gathers, ahead as it strikes, and on the floor. */
function ringOf({ frame, isHurt, isTired, pose, sink, thrust, view }: Moment): Ring {
	let ahead = { down: [0, 5], side: [9, 0], up: [0, -6] }[view] as unknown as Point;
	let [x, y] = [30, 32 + sink];
	return choose<Ring>(
		{ middle: [x, y + 4], wide: 18, tall: 7, turn: frame * 0.25 },
		[isTired || pose === "fall", { middle: [x, 44], wide: 15, tall: 4.4, turn: 0.3 }],
		[isHurt, { middle: [x, y + 7], wide: 20, tall: 5, turn: 0.7 }],
		[thrust < 0, { middle: [x, y - 3 + thrust * 3], wide: 19, tall: 6.4, turn: frame * 0.5 }],
		[
			thrust > 0,
			{ middle: [x + ahead[0] * thrust, y - 3 + ahead[1] * thrust], wide: 17, tall: 6, turn: 0.2 },
		],
	);
}

/** Half of the ring, behind its body or before it. The bones shine while the spell is near. */
function drawRing(figure: Figure, moment: Moment, isBefore: boolean): void {
	let { middle, tall, turn, wide } = ringOf(moment);
	let isLit = moment.thrust !== 0 && !moment.isHurt;
	let isFallen = moment.isTired || moment.pose === "fall";
	let at = (share: number): Point => [
		middle[0] + Math.cos(share * Math.PI * 2) * wide,
		middle[1] + Math.sin(share * Math.PI * 2) * tall,
	];
	if (isLit) {
		let half = Array.from({ length: 9 }, (_, index) => at((isBefore ? 0 : 0.5) + index / 16));
		figure.mark(limb(half, 1.2, 1.2, "g"));
	}
	for (let index = 0; index < BONES; index++) {
		let share = ((index + turn) / BONES) % 1;
		if (share < 0.5 !== isBefore) continue;
		let slope = isFallen
			? index * 0.27 + 0.06
			: Math.atan2(Math.cos(share * Math.PI * 2) * tall, -Math.sin(share * Math.PI * 2) * wide) /
				(Math.PI * 2);
		figure.draw(...smallBone(at(share), slope, 2.6, isLit ? "i" : "tT", 1.6));
	}
}

/** The sockets with their lights, which sink as it rests and go out as it is hurt. */
function drawSockets(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let eye = choose(
		["oooo", "oxxo", "oxxo", ".oo."],
		[isHurt, ["oooo", "oooo", "oooo", ".oo."]],
		[isTired, ["oooo", "oooo", "oxxo", ".oo."]],
		[thrust !== 0, ["oxxo", "xxxx", "xxxx", "oxxo"]],
	);
	let top = Math.round(y - 1);
	if (view === "side") {
		figure.mark(
			pixels(eye, Math.round(x + 1), top),
			pixels(["o", "o"], Math.round(x + 7), top + 3),
		);
		return;
	}
	figure.mark(
		pixels(eye, Math.round(x - 6), top),
		pixels(eye, Math.round(x + 2), top),
		pixels(["oo"], Math.round(x - 1), top + 4),
	);
}

/** The skull, high, round and bare, over a jaw that falls open when it is tired. */
function drawSkull(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let front = view === "side" ? 3 : 0;
	if (view === "up") {
		figure.draw(ball(x, y + 4, 5.4, 4.4, "sS"), ball(x, y - 1.4, 8.6, 7.6, "ssS"));
		figure.mark(pixels(["SSSS"], Math.round(x - 2), Math.round(y + 5)));
		return;
	}
	let hang = choose(0, [isTired, 4], [isHurt, 2], [thrust > 0, 2]);
	if (hang > 0)
		figure.draw(
			ball(x + front, y + 6 + hang, 4.6, 2.6, "sS"),
			ball(x + front, y + 5 + hang * 0.5, 3.4, 1.6 + hang * 0.4, "k"),
		);
	figure.draw(ball(x + front, y + 4.4, 5.6, 3.6, "sS"), ball(x, y - 1.4, 8.6, 7.6, "ssS"));
	drawSockets(figure, [x + front / 3, y], moment);
	if (hang === 0)
		figure.mark(pixels(["o.o.o", "o.o.o"], Math.round(x + front - 2.5), Math.round(y + 6)));
}

/** The collar: one tall piece of cloth that opens at both sides of the skull. */
function drawCollar(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x + 5, y + 3],
					[x + 6, y - 1],
					[x - 3, y - 2],
					[x - 13, y - 9],
					[x - 10, y + 1],
					[x - 4, y + 4],
				],
				"e",
			),
		);
		figure.mark(
			limb(
				[
					[x - 10.6, y - 5.4],
					[x - 5, y + 0.6],
				],
				1.4,
				1.4,
				"d",
			),
		);
		return;
	}
	let edge = (side: number): Point[] => [
		[x + side * 6, y - 3],
		[x + side * 14, y - 9],
		[x + side * 11, y + 1],
		[x + side * 5, y + 4],
	];
	figure.draw(flat([...edge(-1), ...edge(1).reverse()], "e"));
	figure.mark(
		limb(
			[
				[x - 12, y - 6],
				[x - 8, y],
			],
			1.4,
			1.4,
			"d",
		),
	);
	if (view === "up")
		figure.mark(
			limb(
				[
					[x - 7, y + 1],
					[x + 7, y + 1],
				],
				1,
				1,
				"d",
			),
		);
}

/** Two wide ribs over the dark between them, and a skirt to its knees. */
function drawTrunk(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let half = view === "side" ? 4.2 : 5.6;
	figure.draw(ball(x, y, half, 5, "k"));
	figure.mark(
		limb(
			[
				[x - half + 1, y - 0.6],
				[x + half - 1, y - 0.6],
			],
			1,
			1,
			"sS",
		),
		limb(
			[
				[x - half + 1.4, y + 2.6],
				[x + half - 1.4, y + 2.6],
			],
			1,
			1,
			"sS",
		),
	);
	figure.draw(
		flat(
			[
				[x - half, y + 4],
				[x + half, y + 4],
				[x + half + 2 + step, y + 11],
				[x + step, y + 12],
				[x - half - 2 + step, y + 11],
			],
			"c",
		),
		flat(
			[
				[x - half, y + 4],
				[x - 1, y + 4],
				[x - 2 + step, y + 12],
				[x - half - 2 + step, y + 11],
			],
			"b",
		),
	);
}

/** Half a cape, one plain piece from the shoulder on its left. */
function drawCape(figure: Figure, [x, y]: Point, { frame, step, thrust, view }: Moment): void {
	let sway = step * 1.4 + (frame % 2) * 0.7;
	let blow = Math.max(0, thrust) * 3;
	let corners: Readonly<Record<Moment["view"], ReadonlyArray<Point>>> = {
		down: [
			[-5, -4],
			[7, -5],
			[11, 1],
			[13 + sway, 12],
			[7 + sway, 14],
			[1, 10],
		],
		side: [
			[3, -5],
			[-5, -5],
			[-9 - blow, 4],
			[-12 - sway - blow, 12],
			[-6 - sway, 14],
			[1, 9],
		],
		up: [
			[6, -5],
			[-7, -5],
			[-11, 1],
			[-13 - sway, 12],
			[-6 - sway, 14.6],
			[3 + sway * 0.5, 13],
		],
	};
	let at = ([across, down]: Point): Point => [x + across, y + down];
	let way = view === "down" ? -1 : 1;
	figure.draw(flat(corners[view].map(at), "b"));
	if (view === "down") figure.mark(limb([at([3, -2]), at([6 + sway, 9])], 2, 1.6, "a"));
	else figure.mark(limb([at([-5 * way, -2]), at([-9 * way - blow * 0.6 - sway, 10])], 2, 1.6, "a"));
}

/** Where its elbow and its hand are from a shoulder, on a side. */
function reachOf(moment: Moment, side: number): readonly [Point, Point] {
	let { isHurt, isTired, step, thrust, view } = moment;
	let hold = (elbow: Point, hand: Point): readonly [Point, Point] => [elbow, hand];
	let isSide = view === "side";
	let pushed = {
		down: hold([side * 3, 3.4], [-side * 0.6, 7.6 + thrust]),
		side: hold([4, 1.4], [9 + thrust * 2, -1 - side]),
		up: hold([side * 3, -3], [side * 0.6, -9 - thrust * 2]),
	}[view];
	return choose(
		isSide ? hold([-1.6, 4], [2.6 + step * side * 2, 7]) : hold([side * 3.4, 3.4], [side * 3, 8]),
		[isHurt, hold([side * 4.6, 0], [side * 7, 4])],
		[isTired, hold([side * 1.4, 5], [side * 0.8 + (isSide ? 3 : 0), 11])],
		[
			thrust < 0,
			isSide ? hold([side * 4.6, -2], [side * 6 + 1, -9]) : hold([side * 5, -2], [side * 7.4, -10]),
		],
		[thrust > 0, pushed],
	);
}

/** A hand of bone, wider than its wrist: a palm with three fingers that open and a thumb, and a light when it casts. */
function drawHand(
	figure: Figure,
	wrist: Point,
	angle: number,
	thumb: number,
	isCasting: boolean,
): void {
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across * thumb);
	let finger = (across: number, out: number, far: number): Shape =>
		shaped([at(1.6, across), at(far, across + out)], [1, 0.8], "s");
	figure.draw(
		finger(-1.6, -1, 4.6),
		finger(0.4, 0, 5.2),
		finger(2, 1.4, 3.4),
		flat([at(-1, -1), at(-1, 1), at(0.6, 2.8), at(2.4, 2.4), at(2.4, -2.4), at(0.6, -2.4)], "s"),
	);
	if (isCasting) figure.mark(ball(...at(1.2, 0), 1.7, 1.7, "i"));
	else figure.mark(ball(...at(0.8, 1), 1, 1, "S"));
}

/** An arm in a short sleeve that opens like a bell, out of which come a thin bone and the knob of its wrist. */
function drawArm(figure: Figure, [x, y]: Point, side: number, moment: Moment): void {
	let [elbow, hand] = reachOf(moment, side);
	let from: Point = [x, y];
	let bend: Point = [x + elbow[0], y + elbow[1]];
	let wrist: Point = [x + hand[0], y + hand[1]];
	let angleTo = ([startX, startY]: Point, [endX, endY]: Point): number =>
		(Math.atan2(endY - startY, endX - startX) * 180) / Math.PI + 90;
	let ahead = angleTo(bend, wrist);
	let isCasting = moment.thrust !== 0 && !moment.isHurt;
	drawHand(figure, wrist, ahead, moment.view === "side" ? 1 : side, isCasting);
	figure.draw(
		shaped(
			[bend, [(bend[0] + wrist[0]) / 2, (bend[1] + wrist[1]) / 2], wrist],
			[1.7, 0.9, 1.5],
			"sS",
		),
	);
	let along = angleTo(from, bend);
	let hem = (far: number, across: number): Point =>
		reach(reach(bend, along, far), along + 90, across);
	figure.draw(
		flat([hem(1.4, 3.4), hem(0.4, 0), hem(1.4, -3.4), hem(-2, -1.8), hem(-2, 1.8)], "e"),
		shaped([from, bend], [2.6, 1.9], "de"),
	);
}

/** Its shins under the rags, with a knob at the knee and at the ankle, and long feet of bone. */
function drawLegs(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let wide = (isSide ? 1.4 : 3.4) + (thrust === 0 ? 0 : 0.8);
		let foot: Point = [
			30 + side * wide + (isSide ? step * side * 3 : 0),
			44 - Math.max(0, step * side) * 1.6,
		];
		let start: Point = [x + side * (isSide ? 0.6 : 2.6), y + 5];
		figure.draw(
			shaped(
				[start, [(start[0] + foot[0]) / 2, (start[1] + foot[1]) / 2], [foot[0], foot[1] - 1.6]],
				[2.4, 1, 1.7],
				"sS",
			),
		);
		let toe = isSide ? 5 : 3.4;
		let heel = isSide ? -2.4 : -3.4;
		figure.draw(
			flat(
				[
					[foot[0] - 1.6, foot[1] - 2],
					[foot[0] + 1.6, foot[1] - 2],
					[foot[0] + toe, foot[1] - 0.4],
					[foot[0] + toe, foot[1] + 1.2],
					[foot[0] + heel, foot[1] + 1.2],
				],
				"s",
			),
		);
		let toes = isSide ? 2.6 : -1.4;
		figure.mark(pixels(["S.S"], Math.round(foot[0] + toes), Math.round(foot[1])));
	}
}

/** It on its feet, with the ring around it. */
function drawStanding(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let isUp = view === "up";
	let at: Point = [30 + (isSide ? choose(thrust * 1.6, [isHurt, -2]) : 0), 31 + sink];
	let shoulder = (side: number): Point => [at[0] + side * (isSide ? 1 : 6.4), at[1] - 2];
	let isAway = isUp && thrust > 0;
	let sides = isSide ? [1] : [-1, 1];
	let head: Point = [
		at[0] + choose(0, [isSide && isTired, 3], [isSide, 1]),
		at[1] - 13 + (isTired ? 2.4 : 0),
	];
	drawRing(figure, moment, false);
	let isCovered = view === "down" && thrust === 0 && !isHurt;
	if (isSide) drawCape(figure, at, moment);
	if (isAway) for (let side of sides) drawArm(figure, shoulder(side), side, moment);
	if (isSide) drawArm(figure, shoulder(1), -1, moment);
	drawLegs(figure, at, moment);
	if (isSide) drawCollar(figure, [at[0], at[1] - 5], view);
	drawTrunk(figure, at, moment);
	if (isCovered) for (let side of sides) drawArm(figure, shoulder(side), side, moment);
	if (!isSide) {
		drawCape(figure, at, moment);
		drawCollar(figure, [at[0], at[1] - 5], view);
	}
	figure.head([at[0], at[1] - 5], () => drawSkull(figure, head, moment));
	if (!isAway && !isCovered) for (let side of sides) drawArm(figure, shoulder(side), side, moment);
	drawRing(figure, moment, true);
	return figure;
}

/** What is left of it: the cape over a heap of bones, and the skull that rolled off it. */
function drawFallen(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let way = moment.view === "up" ? -1 : 1;
	let at = (across: number, down: number): Point => [30 + across * way, down];
	for (let [across, down, turn] of [
		[14, 38, 0.4],
		[17, 45, 0.02],
		[-1, 47, 0.45],
	] as const)
		figure.draw(...smallBone(at(across, down), turn, 2.6, "tT", 1.6));
	figure.draw(flat([at(-6, 44), at(-8, 33), at(1, 39), at(2, 45)], "e"));
	figure.draw(flat([at(-3, 41), at(4, 37), at(11, 39), at(17, 44), at(10, 47), at(-3, 46.6)], "b"));
	figure.mark(limb([at(2, 40.6), at(9, 41.4)], 1.6, 1.4, "a"));
	let head = at(-10, 39);
	figure.head(at(-4, 43), () =>
		drawSkull(figure, head, {
			...moment,
			view:
				moment.view === "side"
					? "side"
					: choose<Moment["view"]>("down", [moment.view === "up", "up"]),
			isHurt: true,
		}),
	);
	return figure;
}

/** The Skeleton Mage. */
export const SKELETON_MAGE: StyleCreature = {
	head: 33,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1,
		rest: null,
		draw: (moment) =>
			moment.pose === "fall" && moment.frame === 1 ? drawFallen(moment) : drawStanding(moment),
		palettes: coatsOf({
			a: "#48c8b0",
			b: "#208c8c",
			c: "#185468",
			d: "#c080f0",
			e: "#8048b8",
			f: "#442c58",
			t: "#b4dcd8",
			T: "#6c9ca4",
			s: "#f8f0d8",
			S: "#c0b090",
			k: "#241c30",
			i: "#dcfffc",
			g: "#70d8d0",
			x: "#90fff0",
		}),
	},
};
