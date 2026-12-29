/**
 * The Oni: the ogre of folk tales, with two horns in a mane that never saw a comb, trousers of striped hide and an
 * iron club as long as its arm. Once hurt it turns red and its hair stands on end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, reach, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The size of its drawing, and the place of its feet. */
const FRAME = { width: 84, height: 72 } as const;
const FEET: Point = [42, 60];

/** The phase it fights in once it is red with rage. */
const RAGE = 1;

/** The skin of each phase, from light to shade; the red stays red in every coat. */
const CALM_SKIN = "abc";
const RED_SKIN = "rRq";

/** The skin it has in a moment. */
function skinOf({ phase }: Moment): string {
	return phase === RAGE ? RED_SKIN : CALM_SKIN;
}

/** Hair that stands out in locks of uneven length around a place, shorter under the chin. */
function locks([x, y]: Point, inner: number, outer: number, key: string): Shape {
	let corners = Array.from({ length: 22 }, (_, index): Point => {
		let uneven = 1 + Math.sin(index * 2.7) * 0.14;
		let angle = (index / 22) * 360;
		let low = Math.cos((angle * Math.PI) / 180) < -0.5 ? 0.72 : 1;
		return reach([x, y], angle, (index % 2 === 0 ? outer * uneven : inner) * low);
	});
	return flat(corners, key);
}

/** A horn that leaves the forehead outwards and turns up. */
function drawHorn(figure: Figure, [x, y]: Point, side: number): void {
	figure.draw(
		limb(
			[
				[x, y],
				[x + side * 4.4, y - 3.6],
				[x + side * 4.6, y - 11],
			],
			2.8,
			0.6,
			"iIj",
		),
	);
	figure.mark(
		limb(
			[
				[x + side * 0.4 - 1.6, y - 1.6],
				[x + side * 0.4 + 2, y - 2],
			],
			0.5,
			0.5,
			"j",
		),
	);
}

/** Both horns, one of them nearer as seen from its side. */
function drawHorns(figure: Figure, [x, y]: Point, isSide: boolean): void {
	for (let side of isSide ? [-0.3, 0.9] : [-1, 1])
		drawHorn(figure, [x + side * 5, y - 5.4], Math.sign(side));
}

/** Its mouth, with the two teeth that come up out of it: shut in a scowl, or wide open as it strikes. */
function drawMouth(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust }: Moment): void {
	if (thrust > 0 || isTired || isHurt)
		figure.mark(ball(x, y + 0.6, 3.6, isTired ? 1.6 : 2.4, "k"), ball(x, y + 1.6, 2, 0.8, "t"));
	else
		figure.mark(
			limb(
				[
					[x - 3.6, y + 1],
					[x, y],
					[x + 3.6, y + 1],
				],
				0.6,
				0.6,
				"o",
			),
		);
	for (let side of [-1, 1])
		figure.mark(
			flat(
				[
					[x + side * 3.4 - 1, y + 1.4],
					[x + side * 3.4 + 1, y + 1.4],
					[x + side * 3.8, y - 2.2],
				],
				"w",
			),
		);
}

/** The face under the hair: heavy brows, small eyes, a broad nose and a jaw wider than the forehead. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let skin = skinOf(moment);
	let front = isSide ? 3.4 : 0;
	figure.draw(
		ball(x + front * 0.5, y, isSide ? 7.8 : 8.8, 7.4, skin),
		ball(x + front, y + 4, 6.4, 4, skin),
	);
	drawEyes(figure, [x + front + (isSide ? 0.6 : 0), y - 1], moment, ["xxo", "xxo"], 2);
	for (let side of isSide ? [1] : [-1, 1])
		figure.mark(
			limb(
				[
					[x + front + side * 0.8, y - 1.4],
					[x + front + side * 6, y - 3.4],
				],
				0.6,
				0.7,
				"o",
			),
		);
	figure.draw(ball(x + front * 2, y + 1.8, 2, 1.4, skin.slice(0, 2)));
	drawMouth(figure, [x + front * 1.4, y + 5], moment);
}

/** Its head: the mane all around, the horns through it and the face, which from behind the mane covers. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, isTired, phase, view } = moment;
	let isRed = phase === RAGE;
	let isSide = view === "side";
	let outer = choose(16 + frame * 0.5, [isTired, 14], [isRed, 19]);
	let back = isSide ? -3 : 0;
	figure.draw(locks([x + back, y - 0.6], 10, outer, "m"));
	if (view !== "up") drawFace(figure, [x, y], moment);
	else {
		drawHorns(figure, [x, y - 2], false);
		figure.draw(
			flat(
				[
					[x - 9, y - 4],
					[x - 4, y - 8.6],
					[x + 4, y - 8.6],
					[x + 9, y - 4],
					[x + 9, y + 9],
					[x + 4, y + 7],
					[x + 1, y + 13],
					[x - 3, y + 8],
					[x - 7, y + 11],
				],
				"m",
			),
		);
		for (let [across, tall] of [
			[-5, 7],
			[0, 9],
			[5, 6],
		] as const)
			figure.mark(
				limb(
					[
						[x + across * 0.6, y - 4],
						[x + across, y + tall],
					],
					0.7,
					0.4,
					"M",
				),
			);
	}
	if (view === "up") return;
	drawHorns(figure, [x, y], isSide);
	figure.draw(
		flat(
			[
				[x - 8 + back, y - 1.6],
				[x - 7 + back, y - 8],
				[x - 3, y - 11],
				[x - 1, y - 9.4],
				[x + 3, y - 11.4],
				[x + 7, y - 8],
				[x + 7.6, y - 3.6],
				[x + 4, y - 6],
				[x + 1, y - 3.8],
				[x - 2, y - 6],
				[x - 5, y - 3.4],
			],
			"m",
		),
	);
	figure.mark(
		limb(
			[
				[x - 4, y - 7],
				[x + 1, y - 7.8],
			],
			0.7,
			0.5,
			"w",
		),
	);
}

/** Its club: iron that widens to the end, with rows of studs. */
function drawClub(
	figure: Figure,
	hand: Point,
	angle: number,
	{ frame, pose, thrust, view }: Moment,
): void {
	if (pose === "fall" && frame === 1) return;
	let tilt = choose(
		angle,
		[thrust <= -0.6 && view === "down", -16],
		[thrust <= -0.6 && view === "up", 16],
	);
	let at = (along: number, across = 0): Point => reach(reach(hand, tilt, along), tilt + 90, across);
	figure.draw(limb([at(-3), at(5)], 1.3, 1.3, "yF"));
	figure.draw(limb([at(5), at(20)], 2, 4.2, "gGk"));
	for (let [index, along] of [8, 12, 16, 20].entries())
		for (let across of index % 2 === 0 ? [0] : [-2, 2])
			figure.mark(ball(...at(along, across), 0.9, 0.9, "w"));
}

/** Its hide trousers with their stripes, a knotted belt, and the sash that crosses its vest. */
function drawClothes(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let isSide = view === "side";
	let wide = isSide ? 8.4 : 10;
	figure.draw(
		flat(
			[
				[x - wide, y + 3.6],
				[x + wide, y + 3.6],
				[x + wide + 0.6, y + 11],
				[x + 1.4, y + 11.4],
				[x, y + 9.6],
				[x - 1.4, y + 11.4],
				[x - wide - 0.6, y + 11],
			],
			"h",
		),
	);
	for (let across of isSide ? [-6, -1, 4] : [-7.4, -3, 3, 7.4])
		figure.mark(
			flat(
				[
					[x + across - 1.8, y + 5.4],
					[x + across + 1.8, y + 5.4],
					[x + across + step * 0.6, y + 11],
				],
				"H",
			),
		);
	let from: Point = isSide ? [x - 5, y - 7] : [x - 8, y - 6];
	let to: Point = isSide ? [x + 6, y + 3] : [x + 8, y + 3];
	if (view === "up")
		[from, to] = [
			[x + 8, y - 6],
			[x - 8, y + 3],
		];
	figure.draw(limb([from, to], 1.8, 1.8, "yY"));
	figure.draw(
		limb(
			[
				[x - wide + 1, y + 4],
				[x + wide - 1, y + 4],
			],
			1.6,
			1.6,
			"yY",
		),
	);
	if (view === "up")
		figure.draw(
			ball(x, y + 4.4, 2.4, 1.8, "yY"),
			limb(
				[
					[x, y + 5],
					[x + 2.4, y + 10],
				],
				1.3,
				0.8,
				"yY",
			),
		);
	else if (!isSide) figure.draw(ball(x, y + 4.2, 2.2, 2, "yY"));
}

/** Where a hand is from its shoulder, and the angle of the club in it. */
interface Grip {
	at: Point;
	angle: number;
}

/** The grips of the hand with the club for each view: at rest, gathered, halfway and struck. */
const GRIPS: Readonly<Record<Moment["view"], readonly [Grip, Grip, Grip, Grip]>> = {
	down: [
		{ at: [-7, 10.6], angle: -32 },
		{ at: [-8, -10], angle: 28 },
		{ at: [-9.6, 3], angle: -75 },
		{ at: [3, 12], angle: -165 },
	],
	side: [
		{ at: [5, 11.4], angle: 118 },
		{ at: [-9, -9.6], angle: -48 },
		{ at: [11, -3.6], angle: 42 },
		{ at: [12.6, 4.8], angle: 100 },
	],
	up: [
		{ at: [7, 10.6], angle: 32 },
		{ at: [8, -10], angle: -28 },
		{ at: [10.4, -1], angle: 62 },
		{ at: [5, -10], angle: 8 },
	],
};

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** Where the hand with the club is in a moment: a blow that hurts it lifts it a little. */
function gripOf({ isHurt, thrust, view }: Moment): Grip {
	let [rest, gathered, half, struck] = GRIPS[view];
	let share = choose(0, [isHurt, 0.3], [thrust < 0, -thrust]);
	let raised: Grip = {
		at: between(rest.at, gathered.at, share),
		angle: rest.angle + (gathered.angle - rest.angle) * share,
	};
	return choose(raised, [isHurt, raised], [thrust === 1, struck], [thrust > 0, half]);
}

/** An arm that swells at its shoulder and its forearm, with a cord at the wrist and a fist whose thumb crosses it. */
function drawArm(figure: Figure, shoulder: Point, hand: Point, bend: Point, skin: string): void {
	let middle = between(shoulder, hand, 0.46);
	let elbow: Point = [middle[0] + bend[0], middle[1] + bend[1]];
	let angle = (Math.atan2(hand[0] - elbow[0], elbow[1] - hand[1]) * 180) / Math.PI;
	let at = (along: number, across: number): Point =>
		reach(reach(hand, angle, along), angle + 90, across);
	let inner = Math.sign(at(0, 1)[0] - hand[0]) === Math.sign(bend[0]) ? -1 : 1;
	figure.draw(
		shaped(
			[shoulder, between(shoulder, elbow, 0.5), elbow, between(elbow, hand, 0.4), hand],
			[5.2, 4.2, 2.4, 4.4, 2.4],
			skin,
		),
	);
	figure.draw(limb([at(-4, -1.6), at(-4, 1.6)], 1.5, 1.5, "yY"));
	figure.draw(
		flat([at(-3, -3.4), at(0, -5), at(4, -4.4), at(4, 4.4), at(0, 5), at(-3, 3.4)], skin[1]!),
		ball(hand[0] - 1.2, hand[1] - 1.4, 3, 2.4, skin[0]!),
		limb([at(-0.6, inner * 4.4), at(2.4, inner * 2)], 1.6, 1.4, skin.slice(0, 2)),
	);
	figure.mark(limb([at(2, -inner), at(3.8, -inner)], 0.5, 0.5, skin[2]!));
}

/** Its bare legs, with a calf that swells behind and a wide foot of three toes. */
function drawLegs(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, step, thrust, view }: Moment,
	skin: string,
): void {
	let isSide = view === "side";
	let wide = thrust > 0 || isHurt ? 1.2 : 0;
	for (let side of [-1, 1]) {
		let stride = step * side;
		let foot: Point = [
			FEET[0] + side * ((isSide ? 3 : 6.6) + wide) + (isSide ? stride * 5 : 0),
			FEET[1] - 2 - Math.max(0, stride) * 1.6,
		];
		let calf: Point = [foot[0] + (isSide ? -1.4 : side * 0.8), foot[1] - 5];
		figure.draw(
			shaped(
				[[x + side * (isSide ? 1 : 5.4), y + 8], calf, [foot[0], foot[1] - 1.4]],
				[4.4, 4.2, 2.2],
				skin,
			),
		);
		let toes = isSide ? [-0.6, 2.2, 4.6] : [-3.6, 3.6, 0];
		figure.draw(
			ball(foot[0] + (isSide ? 0.6 : 0), foot[1] - 0.6, 3.8, 2.4, skin.slice(0, 2)),
			...toes.map((across) => ball(foot[0] + across, foot[1] + 0.5, 2.1, 1.7, skin.slice(0, 2))),
		);
	}
}

/** Draws it in a moment, with the club behind its body or before it as its arm is. */
function drawOni(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let skin = skinOf(moment);
	let isSide = view === "side";
	let isUp = view === "up";
	let isRaised = thrust < 0 && !isHurt;
	let isAway = isUp && thrust > 0;
	let middle: Point = [FEET[0] + (isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0), 40.6 + sink];
	let turn = isUp ? 1 : -1;
	let shoulderAt = (side: number): Point => [
		middle[0] + (isSide ? 0 : side * 9.6),
		middle[1] - 4.8,
	];
	let strike = (): void => {
		let shoulder = shoulderAt(turn);
		let { angle, at } = gripOf(moment);
		let hand: Point = [shoulder[0] + at[0], shoulder[1] + at[1]];
		drawClub(figure, hand, angle, moment);
		let bend: Point = isSide
			? choose<Point>([-3.4, 0.6], [isRaised, [-4, 3]], [thrust > 0, [-0.4, 3.4]])
			: [turn * (isRaised ? 4.6 : 3), isRaised ? 3 : -0.6];
		drawArm(figure, shoulder, hand, bend, skin);
	};
	let follow = (): void => {
		let shoulder = shoulderAt(-turn);
		let hand: Point = isSide
			? [shoulder[0] - 1 - step * 6, shoulder[1] + 10.4]
			: [shoulder[0] - turn * 6, shoulder[1] + (isHurt ? 8.4 : 11.4)];
		drawArm(figure, shoulder, hand, isSide ? [-3, 0] : [-turn * 3, -0.6], skin);
	};
	if (isAway) strike();
	if (isSide) follow();
	drawLegs(figure, middle, moment, skin);
	figure.draw(ball(...middle, isSide ? 8.8 : 10.4, 8.6, "def"));
	drawClothes(figure, middle, moment);
	if (isRaised) strike();
	if (!isSide) follow();
	let head: Point = [
		middle[0] + (isSide ? choose(1, [isHurt, -1]) : 0),
		middle[1] - 4.8 - (isTired ? 7.5 : 9.4) + (thrust > 0 && !isUp ? 1 : 0),
	];
	figure.head([head[0], middle[1] - 4.8], () => drawHead(figure, head, moment));
	if (!isAway && !isRaised) strike();
	return figure;
}

/** The Oni. */
export const ONI: StyleCreature = {
	phases: 2,
	head: 46,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.7,
		rest: "side",
		draw: drawOni,
		palettes: coatsOf({
			a: "#8088d8",
			b: "#4c50a4",
			c: "#2e2c68",
			d: "#6c5c80",
			e: "#443a58",
			f: "#2c2440",
			F: "#4c1c34",
			r: "#ff8860",
			R: "#d83c34",
			q: "#841c34",
			m: "#f4e8d0",
			M: "#b8a08c",
			i: "#fff0b0",
			I: "#d8a048",
			j: "#94603c",
			h: "#f0b040",
			H: "#50283c",
			y: "#e04c58",
			Y: "#8c2444",
			g: "#9c98ac",
			G: "#64607c",
			k: "#38304c",
			t: "#e06070",
			x: "#ffe860",
		}),
	},
};
