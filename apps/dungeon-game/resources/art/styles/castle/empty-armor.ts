/**
 * The Empty Armor: a suit of plate that still keeps its rounds with nobody inside. Two faint lights look out of the
 * helmet, and it throws a gauntlet because there is no hand in it to keep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** The size of its drawing and the place of its feet. */
const FRAME = { width: 60, height: 50 } as const;
const FEET: Point = [30, 43];

/** Places around a hand or a foot, by how far they are ahead of it and to its side as it points. */
function around([x, y]: Point, angle: number, places: ReadonlyArray<Point>): Point[] {
	let turn = (angle * Math.PI) / 180;
	let [sin, cos] = [Math.sin(turn), Math.cos(turn)];
	return places.map(([ahead, across]) => [
		x + sin * ahead + cos * across,
		y - cos * ahead + sin * across,
	]);
}

/** The gauntlet it throws: a flared cuff and an open hand with its thumb out, by its wrist and the angle it points to. */
export function gauntlet(wrist: Point, angle: number): Shape[] {
	let fingers = [-1, 0, 1].map((across) =>
		flat(
			around(wrist, angle, [
				[4.4, across * 2 - 1.2],
				[9, across * 3.4 - 1],
				[9, across * 3.4 + 1],
				[4.4, across * 2 + 1.2],
			]),
			"a",
		),
	);
	return [
		...fingers,
		flat(
			around(wrist, angle, [
				[1.6, 2],
				[4, 5.6],
				[5.8, 4.8],
				[4.6, 2],
			]),
			"b",
		),
		flat(
			around(wrist, angle, [
				[0, -2],
				[2.6, -3.2],
				[6, -3],
				[6, 3],
				[2.6, 3.2],
				[0, 2],
			]),
			"b",
		),
		flat(
			around(wrist, angle, [
				[-2.6, -3.8],
				[1, -2.2],
				[1, 2.2],
				[-2.6, 3.8],
			]),
			"y",
		),
	];
}

/** A closed gauntlet, a block with its thumb across it and a flared cuff, or the hollow of the sleeve it left. */
function drawFist(figure: Figure, [x, y]: Point, isGone: boolean, thumb: number): void {
	if (isGone) {
		figure.draw(ball(x, y, 3.2, 3, "a"));
		figure.mark(ball(x + 0.2, y + 0.4, 2.1, 2, "k"));
		return;
	}
	figure.draw(
		flat(
			[
				[x - 2.8, y],
				[x + 2.8, y],
				[x + 3.4, y + 2],
				[x + 2.8, y + 4.6],
				[x - 2.8, y + 4.6],
				[x - 3.4, y + 2],
			],
			"b",
		),
		flat(
			[
				[x + thumb * 0.6, y + 0.6],
				[x + thumb * 3.8, y + 0.8],
				[x + thumb * 3.2, y + 3],
				[x + thumb * 0.6, y + 2.6],
			],
			"a",
		),
	);
	figure.draw(
		flat(
			[
				[x - 2, y - 2.2],
				[x + 2, y - 2.2],
				[x + 3.6, y + 0.4],
				[x - 3.6, y + 0.4],
			],
			"y",
		),
	);
}

/** The place in the middle of two others, a little to a side of the line between them. */
function middleOf([x, y]: Point, [toX, toY]: Point, out: number): Point {
	return [(x + toX) / 2 + out, (y + toY) / 2];
}

/** An arm of plates: thick over the elbow and under it, and thin where the round guard covers the joint. */
function drawArm(figure: Figure, [shoulder, elbow, hand]: readonly [Point, Point, Point]): void {
	figure.draw(
		shaped(
			[shoulder, middleOf(shoulder, elbow, 0), elbow, middleOf(elbow, hand, 0), hand],
			[2.4, 2.6, 1.4, 2.9, 1.7],
			"abc",
		),
	);
	figure.draw(ball(elbow[0], elbow[1], 1.9, 1.7, "a"));
}

/** A leg of plates: a full thigh, a guard on its thin knee, a greave that swells behind, and a shoe with a long toe. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, isSide: boolean): void {
	let knee = middleOf(hip, [x, y], isSide ? 1.6 : 0);
	figure.draw(
		shaped(
			[hip, middleOf(hip, knee, 0), knee, middleOf(knee, [x, y], isSide ? -1.2 : 0), [x, y - 1.4]],
			[3, 3, 1.7, 2.8, 1.5],
			"abc",
		),
	);
	let toe = isSide ? 5.6 : 3.4;
	figure.draw(
		flat(
			[
				[x - 2, y - 2.4],
				[x + 1.8, y - 2.4],
				[x + toe, y - 0.2],
				[x + toe, y + 1.2],
				[x - (isSide ? 2.8 : 3.4), y + 1.2],
				[x - (isSide ? 2.8 : 3.4), y - 0.4],
			],
			"b",
		),
	);
	figure.draw(ball(knee[0], knee[1], 2.1, 1.8, "a"));
}

/** The plume from the top of the helmet, which falls behind it. */
function drawPlume(figure: Figure, [x, y]: Point, { frame, step, thrust, view }: Moment): void {
	let sway = step + (frame % 2) * 0.8;
	let falls: Readonly<Record<Moment["view"], ReadonlyArray<Point>>> = {
		down: [
			[x, y - 5],
			[x + 1, y - 10],
			[x + 5, y - 11],
			[x + 8 + sway, y - 6],
		],
		side: [
			[x, y - 5],
			[x - 3, y - 10],
			[x - 8, y - 9],
			[x - 11 - Math.max(0, thrust) * 2, y - 2 + sway],
		],
		up: [
			[x, y - 5],
			[x - 1.4, y - 10],
			[x - 5, y - 8],
			[x - 4 + sway, y + 4],
		],
	};
	figure.draw(limb(curve(falls[view]), 2.6, 1.2, "def"));
}

/** The two lights inside the helmet, which sink and dim as it is hurt or tired. */
function drawLights(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let lit = choose(["x", "x"], [isHurt, ["l"]], [isTired, [".", "l"]], [thrust !== 0, ["w", "x"]]);
	for (let across of view === "side" ? [0.4, 3.4] : [-2.6, 1.6])
		figure.mark(pixels(lit, Math.round(x + across), Math.round(y - 1)));
}

/** The visor, up over the opening like a brow. */
function drawVisor(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x - 6, y - 2],
				[x - 4, y - 5.4],
				[x + 4, y - 5.4],
				[x + 6.4, y - 2],
				[x + 0.6, y - 0.6],
			],
			"a",
		),
	);
	figure.mark(
		limb(
			[
				[x - 4, y - 2.4],
				[x + 4, y - 2.4],
			],
			0.5,
			0.5,
			"c",
		),
	);
}

/** The helmet: under the visor there is nothing but the dark. */
function drawHelmet(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	if (moment.view === "up") {
		figure.draw(ball(x, y, 6.4, 6.6, "abc"));
		figure.mark(
			limb(
				[
					[x - 5, y + 2.6],
					[x + 5, y + 2.6],
				],
				0.6,
				0.6,
				"c",
			),
		);
		drawPlume(figure, [x, y], moment);
		return;
	}
	drawPlume(figure, [x, y], moment);
	figure.draw(ball(x, y, 6.4, 6.6, "abc"));
	let front = isSide ? 2.4 : 0;
	figure.mark(
		ball(x + front, y + 1.4, isSide ? 4 : 4.8, 4.2, "o"),
		ball(x + front, y + 1.4, 3.8, 3.4, "k"),
	);
	drawLights(figure, [x + front * 0.6, y + 2], moment);
	drawVisor(figure, [x + front, y]);
}

/** The short skirt of plates under the breastplate. */
function drawSkirt(figure: Figure, [x, y]: Point, half: number): void {
	figure.draw(
		flat(
			[
				[x - half + 0.6, y + 3],
				[x + half - 0.6, y + 3],
				[x + half + 1, y + 9],
				[x, y + 8],
				[x - half - 1, y + 9],
			],
			"b",
		),
	);
	for (let across of [-0.45, 0.45])
		figure.mark(
			limb(
				[
					[x + half * across, y + 4],
					[x + half * across * 1.3, y + 8],
				],
				0.5,
				0.5,
				"c",
			),
		);
}

/** The breastplate with its belt; from behind, the straps that close it. */
function drawTrunk(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	let half = view === "side" ? 4.8 : 6.4;
	drawSkirt(figure, [x, y], half);
	figure.draw(ball(x, y - 1, half, 5.6, "abc"));
	figure.mark(
		limb(
			[
				[x - half + 1, y + 3.4],
				[x + half - 1, y + 3.4],
			],
			0.8,
			0.8,
			"e",
		),
	);
	if (view === "up") {
		figure.mark(pixels(["eeyyee", "......", "eeyyee"], Math.round(x - 3), Math.round(y - 3)));
		return;
	}
	let front = view === "side" ? 2 : 0;
	figure.mark(
		limb(
			[
				[x + front, y - 4],
				[x + front, y + 1],
			],
			0.5,
			0.5,
			"c",
		),
		pixels(["yy", "yy"], Math.round(x + front - 1), Math.round(y + 2.4)),
	);
}

/** A round guard over a shoulder. */
function drawShoulder(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y - 0.6, 3.7, 3.2, "abc"));
	figure.mark(
		limb(
			[
				[x - 2.4, y + 1.4],
				[x + 2.4, y + 1.4],
			],
			0.5,
			0.5,
			"y",
		),
	);
}

/** Where the elbow and the hand of the arm that throws are from its shoulder. */
function aimOf({ isHurt, isTired, thrust, view }: Moment, side: number): readonly [Point, Point] {
	let hold = (elbow: Point, hand: Point): readonly [Point, Point] => [elbow, hand];
	let aimed = {
		down: hold([side * 3, 3], [side * 0.4, 9]),
		side: thrust < 0 ? hold([2.4, 2.6], [8, -1]) : hold([5, 1], [12, -0.6]),
		up: hold([side * 3.4, -3], [side * 2, -10]),
	}[view];
	return choose(
		view === "side" ? hold([-2.6, 4.6], [2, 8]) : hold([side * 3.6, 4], [side * 1.6, 8.2]),
		[isHurt, hold([side * 4, 3], [side * 7, 6])],
		[isTired, hold([side * 3, 5.4], [side * 0.6, 10])],
		[thrust !== 0, aimed],
	);
}

/** The arm that throws, with its gauntlet on, aimed, or away. */
function drawThrower(figure: Figure, from: Point, side: number, moment: Moment): void {
	let { isBare, isHurt, thrust, view } = moment;
	let [elbow, hand] = aimOf(moment, side);
	let at = ([x, y]: Point): Point => [from[0] + x, from[1] + y];
	drawArm(figure, [from, at(elbow), at(hand)]);
	let isAway = isBare || thrust > 0;
	let angle = { down: 180, side: 90, up: 0 }[view];
	if (thrust < 0 && !isHurt && !isAway) figure.draw(...gauntlet(at(hand), angle));
	else drawFist(figure, at(hand), isAway, view === "side" ? 1 : -side);
	drawShoulder(figure, from);
}

/** The arm that stays: it hangs, or holds the other by its elbow while it aims. */
function drawHelper(figure: Figure, from: Point, side: number, moment: Moment): void {
	let { isHurt, step, thrust, view } = moment;
	let isSide = view === "side";
	let hand: Point = [from[0] + side * 1.6 - (isSide ? step * 2 : 0), from[1] + 8.2];
	if (thrust < 0 && !isHurt)
		hand = [from[0] - side * (isSide ? -5 : 5), from[1] + (view === "up" ? 1 : 5)];
	drawArm(figure, [
		from,
		[(from[0] + hand[0]) / 2 + (isSide ? -2.4 : side * 2.8), from[1] + 4.4],
		hand,
	]);
	drawFist(figure, hand, false, isSide ? 1 : -side);
	drawShoulder(figure, from);
}

/** Both legs, wider as it aims. */
function drawLegs(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let wide = (isSide ? 1.6 : 3.4) + (thrust === 0 ? 0 : 1.2);
		let stride = isSide ? step * side * 3.4 : 0;
		drawLeg(
			figure,
			[x + side * (isSide ? 0.8 : 3), y + 5],
			[30 + side * wide + stride, 42 - Math.max(0, step * side) * 1.6],
			isSide,
		);
	}
}

/** Draws it in a moment: it leans back to aim, and the throw carries it forward. */
function drawArmor(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let x = 30 + (isSide ? choose(thrust * 1.6, [isHurt, -2]) : 0);
	let y = 28 + sink + (isSide ? 0 : Math.max(0, thrust) * (view === "up" ? -1.4 : 1.4));
	let shoulder = (side: number): Point => [x + side * (isSide ? 0 : 7.6), y - 3.6];
	let isAhead = view === "up" && thrust !== 0 && !isHurt;
	if (isAhead) drawThrower(figure, shoulder(turn), turn, moment);
	if (isSide) drawHelper(figure, [x + 1, y - 3], 1, moment);
	drawLegs(figure, [x, y], moment);
	drawTrunk(figure, [x, y], view);
	if (!isSide) drawHelper(figure, shoulder(-turn), -turn, moment);
	if (!isAhead && view === "up") drawThrower(figure, shoulder(turn), turn, moment);
	let forward = choose(0, [isSide && isTired, 2.6], [isSide, 1]);
	figure.head([x, y - 6], () =>
		drawHelmet(figure, [x + forward, y - 12.4 + (isTired ? 3 : 0)], moment),
	);
	if (view !== "up") drawThrower(figure, shoulder(turn), turn, moment);
	return figure;
}

/** The Empty Armor. */
export const EMPTY_ARMOR: StyleCreature = {
	isBared: true,
	head: 35,
	thrown: { gauntlet: "castle/empty-armor-gauntlet" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1,
		rest: "side",
		draw: drawArmor,
		palettes: coatsOf({
			a: "#e8e4d4",
			b: "#a09c98",
			c: "#5c5868",
			d: "#90b8f8",
			e: "#4c68c8",
			f: "#303878",
			y: "#e8b858",
			Y: "#94683c",
			k: "#15101f",
			l: "#3c7c88",
			x: "#88fff0",
		}),
	},
};
