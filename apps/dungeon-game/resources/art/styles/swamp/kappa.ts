/**
 * The Kappa: a river creature with a beak and the shell of a turtle, whose strength is the water in the dish on its
 * head; once that spills, its hair and its arms hang.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The middle of the figure and the line of its feet. */
const FEET: Point = [26, 36];

/** The dish on its head: a pale rim around the water, or around its dry bottom. */
function drawDish(figure: Figure, [x, y]: Point, { frame, isBare, isHurt }: Moment): void {
	let tilt = isHurt ? 1 : 0;
	figure.draw(ball(x, y + tilt, 6.4, 2.8, "pP"));
	if (isBare) {
		figure.mark(
			ball(x, y + 0.2 + tilt, 4.8, 1.7, "q"),
			limb(
				[
					[x - 1, y - 0.6 + tilt],
					[x + 1, y + 1 + tilt],
				],
				0.5,
				0.5,
				"o",
			),
		);
		return;
	}
	figure.mark(
		ball(x, y + tilt, 5, 1.9, "u"),
		ball(x - 1.4 + (frame % 2), y - 0.4 + tilt, 1.5, 0.7, "w"),
	);
}

/** The ring of hair around the dish: short spikes that stand out, and hang when it is weak. */
function drawHair(figure: Figure, [x, y]: Point, { isBare, isTired, view }: Moment): void {
	let isSoft = isBare || isTired;
	let from = view === "side" ? -7 : -6.6;
	let to = view === "side" ? 3.4 : 6.6;
	let low = choose(0.8, [view === "up", 3], [isSoft, -4.4]);
	let tufts = [0, 1, 2, 3, 4, 5].map((index) => {
		let share = index / 5;
		let root = from + (to - from) * share;
		let out = view === "side" ? share - 1 : share * 2 - 1;
		let middle = 1 - Math.abs(share * 2 - 1);
		return flat(
			[
				[x + root - 1.7, y - 1.6],
				[x + root + 1.7, y - 1.6],
				[x + root + out * (isSoft ? 1 : 4), y + (isSoft ? 5.4 : 2) + low * middle],
			],
			"h",
		);
	});
	figure.draw(ball(x, y - 0.6, 6.8, 2.6, "h"), ...tufts);
	figure.mark(
		limb(
			[
				[x - 5.4, y - 0.4],
				[x - 2, y + 1],
			],
			0.6,
			0.6,
			"H",
		),
	);
}

/** Its head: a round green face, two big eyes and a short beak. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isBare, isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let nod = isBare && !isHurt ? 1.6 : 0;
	let top = y + nod;
	figure.draw(ball(x, top, 7, 6.6, "abc"));
	if (view !== "up") {
		let front = isSide ? 4.4 : 0;
		drawEyes(
			figure,
			[x + (isSide ? 1.6 : 0), top - 1.4],
			{ ...moment, isTired: isTired || isBare },
			["xx", "xo", "xo"],
			isSide ? 1 : 1.6,
		);
		let isOpen = thrust > 0;
		if (isOpen) figure.draw(ball(x + front, top + 5, 2.6, 1.6, "Y"));
		figure.draw(
			isSide
				? flat(
						[
							[x + 2.6, top + 0.6],
							[x + 6, top + 0.4],
							[x + 9.6, top + 2.8],
							[x + 8.6, top + 4.6],
							[x + 3, top + 4.4],
						],
						"y",
					)
				: flat(
						[
							[x - 3.4, top + 2.6],
							[x, top + 1.4],
							[x + 3.4, top + 2.6],
							[x + 2, top + 4],
							[x, top + 5],
							[x - 2, top + 4],
						],
						"y",
					),
		);
		figure.mark(
			limb(
				isSide
					? [
							[x + 4, top + 3.6],
							[x + 8, top + 3.6],
						]
					: [
							[x - 2.4, top + 3.4],
							[x, top + 4.2],
							[x + 2.4, top + 3.4],
						],
				0.5,
				0.5,
				"Y",
			),
		);
	}
	drawHair(figure, [x, top - 5.2], moment);
	drawDish(figure, [x, top - 7.4], moment);
}

/** Its shell, whole from behind and in profile from its side, with the plates drawn on it. */
function drawShell(figure: Figure, [x, y]: Point, { view }: Moment): void {
	if (view === "down") {
		figure.draw(ball(x, y - 0.6, 8.8, 7.4, "ef"));
		return;
	}
	if (view === "side") {
		figure.draw(ball(x - 4, y - 0.4, 6.4, 7.4, "def"));
		figure.mark(
			limb(
				[
					[x - 9, y - 2],
					[x - 4, y - 1],
					[x - 5, y + 5],
				],
				0.6,
				0.6,
				"f",
			),
			limb(
				[
					[x - 4, y - 1],
					[x - 4, y - 7],
				],
				0.6,
				0.6,
				"f",
			),
		);
		return;
	}
	figure.draw(ball(x, y - 0.4, 9, 7.8, "def"));
	let plate: Point[] = [
		[x - 3.4, y - 3],
		[x + 3.4, y - 3],
		[x + 4.4, y + 0.6],
		[x, y + 3.6],
		[x - 4.4, y + 0.6],
		[x - 3.4, y - 3],
	];
	figure.mark(limb(plate, 0.6, 0.6, "f"));
	for (let [from, to] of [
		[plate[0]!, [x - 5, y - 6]],
		[plate[1]!, [x + 5, y - 6]],
		[plate[2]!, [x + 8.4, y + 1.6]],
		[plate[4]!, [x - 8.4, y + 1.6]],
		[plate[3]!, [x, y + 7]],
	] satisfies ReadonlyArray<[Point, Point]>)
		figure.mark(limb([from, to], 0.6, 0.6, "f"));
}

/** The middle between two joints, where a muscle swells. */
function halfway([fromX, fromY]: Point, [toX, toY]: Point): Point {
	return [(fromX + toX) / 2, (fromY + toY) / 2];
}

/** The angle from a joint to the next, in degrees from the top. */
function angleTo([fromX, fromY]: Point, [toX, toY]: Point): number {
	return (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI + 90;
}

/** The plates of its belly, paler than its skin. */
function drawBelly(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	if (view === "up") return;
	let front = view === "side" ? 2.4 : 0;
	figure.mark(ball(x + front, y + 0.4, view === "side" ? 3 : 4.4, 4.6, "yY"));
	for (let down of [-1, 1.6])
		figure.mark(
			limb(
				[
					[x + front - 3, y + down],
					[x + front + 3, y + down],
				],
				0.5,
				0.5,
				"Y",
			),
		);
}

/** An arm that hangs from a round shoulder, with a wide webbed hand and a claw at each of its three points. */
function drawArm(figure: Figure, from: Point, wrist: Point, side: number, isSide: boolean): void {
	let middle = halfway(from, wrist);
	let elbow: Point = isSide
		? [middle[0] - 1.6, middle[1] + 2.2]
		: [middle[0] + side * 2.6, middle[1] + 0.4];
	let angle = angleTo(elbow, wrist);
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across);
	figure.draw(
		flat(
			[
				at(-1, -1),
				at(-1, 1),
				at(1.4, 3.4),
				at(3.2, 3.6),
				at(3, 1.8),
				at(4.4, 0),
				at(3, -1.8),
				at(3.2, -3.6),
				at(1.4, -3.4),
			],
			"a",
		),
	);
	figure.mark(
		...[-3, 0, 3].map((across) => ball(...at(across === 0 ? 3.6 : 2.6, across), 0.7, 0.7, "y")),
	);
	figure.draw(
		shaped(
			[from, halfway(from, elbow), elbow, halfway(elbow, wrist), wrist],
			[2.6, 2, 1.2, 2.3, 1.1],
			"abc",
		),
	);
}

/** A short bowed leg with a thick thigh, on a webbed foot as wide as a leaf. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, side: number, isSide: boolean): void {
	let knee: Point = isSide ? [halfway(hip, [x, y])[0] + 1.8, y - 3.6] : [x + side * 1.6, y - 3.6];
	figure.draw(shaped([hip, knee, [x, y - 1.2]], [3, 2.4, 1.2], "bc"));
	let foot: Point[] = isSide
		? [
				[x - 2.4, y - 1.4],
				[x + 1, y - 2],
				[x + 5, y - 1],
				[x + 5, y + 0.6],
				[x - 2.4, y + 0.6],
			]
		: [
				[x - 1.4, y - 2],
				[x + 1.4, y - 2],
				[x + 3.8, y + 0.6],
				[x - 3.8, y + 0.6],
			];
	figure.draw(flat(foot, "b"));
	figure.mark(
		pixels([isSide ? "y.y" : "y.y.y"], Math.round(x + (isSide ? 2 : -2.4)), Math.round(y - 0.4)),
	);
}

/** Where the wrist of its striking hand is from its shoulder: at rest, gathered, halfway and struck. */
const GRIPS: Readonly<Record<Moment["view"], readonly [Point, Point, Point, Point]>> = {
	down: [
		[-3.4, 7],
		[-6.6, -6],
		[-5, 3.4],
		[-0.8, 8],
	],
	side: [
		[4.2, 6.4],
		[9, -7],
		[8.4, 0.8],
		[10, 3.4],
	],
	up: [
		[3.4, 7],
		[6.6, -6],
		[5.9, -6],
		[3.4, -8.4],
	],
};

/** Where that wrist is in a moment; a blow it takes moves it a little towards its gathering. */
function gripOf({ thrust, view }: Moment): Point {
	let [rest, gathered, half, struck] = GRIPS[view];
	if (thrust > 0) return thrust < 1 ? half : struck;
	return [rest[0] + (gathered[0] - rest[0]) * -thrust, rest[1] + (gathered[1] - rest[1]) * -thrust];
}

/** Its two legs, in step, with the feet apart when it strikes or staggers. */
function drawLegs(figure: Figure, [x, y]: Point, { isHurt, step, thrust, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let wide = (thrust > 0 || isHurt ? 0.8 : 0) + 4;
		let foot: Point = [
			FEET[0] + (isSide ? side * 1.4 + stride * 3 : side * wide),
			FEET[1] - Math.max(0, stride) * 1.6,
		];
		drawLeg(figure, [x + side * (isSide ? 0.8 : 3), y + 3.4], foot, side, isSide);
	}
}

/** Draws its pieces in the order that they cover each other from where it is seen. */
function drawBody(figure: Figure, moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let push = isSide ? choose(Math.round(thrust * 2), [isHurt, -2]) : 0;
	let middle: Point = [FEET[0] + push, FEET[1] - 9.6 + sink];
	let shoulder = middle[1] - 3.3;
	let place = (side: number, [across, down]: Point): readonly [Point, Point] => {
		let from: Point = [middle[0] + (isSide ? 0 : side * 5.4), shoulder];
		return [from, [from[0] + across, from[1] + down]];
	};
	let strike = (): void => {
		drawArm(figure, ...place(turn, gripOf(moment)), turn, isSide);
	};
	let follow = (): void =>
		drawArm(
			figure,
			...place(
				-turn,
				isSide
					? [gripOf(moment)[0] - 2.8, gripOf(moment)[1]]
					: [-gripOf(moment)[0], gripOf(moment)[1]],
			),
			-turn,
			isSide,
		);
	let isBehind = view === "up" && thrust > 0;
	let isRaised = thrust < 0;
	if (view !== "up") drawShell(figure, middle, moment);
	if (isBehind) {
		strike();
		follow();
	}
	if (isSide) follow();
	drawLegs(figure, middle, moment);
	figure.draw(ball(...middle, isSide ? 5.1 : 6, 5.6, "abc"));
	drawBelly(figure, middle, view);
	if (isRaised && !isSide) strike();
	if (!isSide && !isBehind) follow();
	if (view === "up") drawShell(figure, middle, moment);
	let head: Point = [
		middle[0] + choose(0, [isSide && isHurt, -1], [isSide, 1]),
		shoulder - 6.6 * (isTired ? 0.8 : 1) + (thrust > 0 && view !== "up" ? 1 : 0),
	];
	figure.head([head[0], shoulder], () => drawHead(figure, head, moment));
	if (isSide || (!isBehind && !isRaised)) strike();
	return figure;
}

/** Draws it in a moment: it squats as its hands come down, and stoops without its water. */
function drawKappa(moment: Moment): Figure {
	let { isBare, sink, thrust } = moment;
	let squat = Math.max(0, thrust) * 3 + (isBare && thrust === 0 ? 1 : 0);
	return drawBody(new Figure(52, 44), { ...moment, sink: sink + squat });
}

/** The Kappa. */
export const KAPPA: StyleCreature = {
	isBared: true,
	head: 28,
	drawing: {
		width: 52,
		height: 44,
		feet: FEET,
		shadow: 1,
		rest: "side",
		draw: drawKappa,
		palettes: coatsOf({
			a: "#a0e078",
			b: "#4ca85c",
			c: "#28685c",
			d: "#e8b870",
			e: "#a8703c",
			f: "#643c30",
			y: "#ffe088",
			Y: "#c08838",
			h: "#30283c",
			H: "#6c6080",
			p: "#f4d8a0",
			P: "#b08c60",
			q: "#8c6c54",
			u: "#58c0f0",
			x: "#ffffff",
		}),
	},
};
