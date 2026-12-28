/**
 * The Cyclops of the city of bronze: a smith's helper as wide as a furnace, whose one eye takes half of its head,
 * with a leather apron and fists like hammers. It pulls a stone out of the floor and holds it up while it aims.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, reach, shaped } from "../../creatures/figure";

/** The size of its drawing, and the place of its feet. */
const FRAME = { width: 80, height: 78 } as const;
const FEET: Point = [40, 72];

/** The piece of the floor it tore out: a thick slab, lit on top and broken below. */
function drawStone(figure: Figure, [x, y]: Point, half: number): void {
	figure.draw(
		flat(
			[
				[x - half, y],
				[x + half, y],
				[x + half - 1, y + 9],
				[x + half * 0.4, y + 12],
				[x - half * 0.3, y + 9],
				[x - half + 1, y + 11],
			],
			"R",
		),
		flat(
			[
				[x + half - 6, y],
				[x + half, y],
				[x + half - 1, y + 9],
				[x + half - 6, y + 11],
			],
			"U",
		),
		flat(
			[
				[x - half + 4, y - 6],
				[x + half + 1, y - 6],
				[x + half, y],
				[x - half, y],
			],
			"r",
		),
	);
}

/** Its only eye: round and wide, narrow as it aims, half shut when it is tired and squeezed as it is hurt. */
function drawEye(
	figure: Figure,
	[x, y]: Point,
	{ frame, isHurt, isTired, thrust, view }: Moment,
): void {
	let wide = view === "side" ? 5 : 6.6;
	if (isHurt) {
		for (let side of [-1, 1])
			figure.mark(
				limb(
					[
						[x - 4, y - 3 * side],
						[x + 4, y + 3 * side],
					],
					1,
					1,
					"o",
				),
			);
		return;
	}
	let open = choose(5.6, [isTired, 2.4 - frame], [thrust < 0, 4], [thrust > 0, 6]);
	figure.draw(ball(x, y, wide, open, "w"));
	if (open > 2)
		figure.mark(
			ball(x + 0.4, y + 0.3, 3.4, Math.min(3.4, open), "x"),
			ball(x + 0.4, y + 0.3, 1.7, Math.min(2, open), "o"),
		);
	let low = thrust < 0 ? 2 : 0;
	figure.draw(
		limb(
			[
				[x - wide - 1, y - open - 0.6],
				[x, y - open - 1.4 + low],
				[x + wide + 1, y - open - 0.6],
			],
			1.9,
			1.9,
			"h",
		),
	);
}

/** Its head: a big round one, sunk between the shoulders, with the eye, a wide mouth and one stub of a horn. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let front = isSide ? 5 : 0;
	figure.draw(
		flat(
			[
				[x - 4, y - 10],
				[x - 1 + front * 0.4, y - 19],
				[x + 5, y - 10],
			],
			"i",
		),
	);
	for (let side of isSide ? [] : [-1, 1]) figure.draw(ball(x + side * 13, y + 2, 3.4, 3.6, "bc"));
	figure.draw(
		ball(x, y, 13, 12, "abc"),
		ball(x + front * 0.7, y + 6, isSide ? 9.4 : 11, 6.4, "bbc"),
	);
	if (isSide) figure.draw(ball(x - 6, y + 3, 3, 3.6, "abc"));
	if (view === "up") return;
	drawEye(figure, [x + front, y - 1], moment);
	let mouth: Point = [x + front * 1.4, y + 8];
	if (thrust > 0 || isHurt || isTired) figure.mark(ball(...mouth, 4.4, 2.2, "k"));
	else
		figure.mark(
			limb(
				[
					[mouth[0] - 4.4, mouth[1]],
					[mouth[0] + 4.4, mouth[1]],
				],
				0.8,
				0.8,
				"o",
			),
		);
}

/** Its body: a barrel in a shirt under a plain apron, whose strings are all that shows from behind. */
function drawBody(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let isSide = view === "side";
	let wide = isSide ? 12.6 : 15.6;
	figure.draw(
		limb(
			[
				[x, y - 3],
				[x, y + 1],
			],
			wide,
			wide - 1.4,
			"mMq",
		),
	);
	if (view === "up") {
		figure.draw(
			limb(
				[
					[x - 14, y + 5],
					[x + 14, y + 5],
				],
				2.2,
				2.2,
				"de",
			),
		);
		figure.draw(ball(x - 3.4, y + 6, 3.4, 2.4, "de"), ball(x + 3.4, y + 6, 3.4, 2.4, "de"));
		return;
	}
	let [left, right] = isSide ? [x - 1, x + 13] : [x - 11, x + 11];
	figure.draw(
		flat(
			[
				[left, y - 8],
				[right, y - 8],
				[right + 1, y + 6],
				[right + 1 + step, y + 14],
				[left - 1 + step, y + 14],
				[left - 1, y + 6],
			],
			"e",
		),
		flat(
			[
				[left, y - 8],
				[left + 5, y - 8],
				[left + 4 + step, y + 14],
				[left - 1 + step, y + 14],
				[left - 1, y + 6],
			],
			"d",
		),
	);
	figure.draw(
		limb(
			[
				[isSide ? x - 11 : x - 14, y + 6],
				[x + (isSide ? 13 : 14), y + 6],
			],
			2.2,
			2.2,
			"f",
		),
	);
	figure.draw(ball(isSide ? x + 9 : x, y + 6, 3.4, 3, "Yz"));
}

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** A fist: a block of knuckles turned the way its arm points, with the thumb across its inner side. */
function drawFist(figure: Figure, [x, y]: Point, angle: number, side: number): void {
	let at = (along: number, across: number): Point =>
		reach(reach([x, y], angle, along), angle + 90, across);
	let inner = Math.cos((angle * Math.PI) / 180) < 0 ? side : -side;
	figure.draw(
		flat([at(-4, -4), at(0, -7), at(6, -6), at(6, 6), at(0, 7), at(-4, 4)], "b"),
		ball(x - 1.6, y - 2, 4.4, 3.4, "a"),
		limb([at(0, inner * 6.4), at(4, inner * 3)], 2.4, 2, "ab"),
	);
	figure.mark(
		...[-2.4, 1.6].map((across) =>
			limb([at(3, across * inner), at(5.6, across * inner)], 0.6, 0.6, "c"),
		),
	);
}

/** An arm that swells at its shoulder and before its wrist, where a cuff of bronze opens over the fist. */
function drawArm(figure: Figure, shoulder: Point, hand: Point, bend: Point, side: number): void {
	let middle = between(shoulder, hand, 0.46);
	let elbow: Point = [middle[0] + bend[0], middle[1] + bend[1]];
	let angle = (Math.atan2(hand[0] - elbow[0], elbow[1] - hand[1]) * 180) / Math.PI;
	figure.draw(
		shaped(
			[shoulder, between(shoulder, elbow, 0.5), elbow, between(elbow, hand, 0.4), hand],
			[6.8, 5.4, 3.3, 6, 3.4],
			"abc",
		),
	);
	figure.draw(shaped([between(elbow, hand, 0.45), between(elbow, hand, 0.7)], [4.2, 5.8], "Yz"));
	drawFist(figure, reach(hand, angle, 1), angle, side);
}

/** Where a hand is: hanging, under the stone over its head, or thrown out before it with nothing in it. */
function handOf(
	[x, y]: Point,
	side: number,
	{ frame, isHurt, isTired, step, thrust, view }: Moment,
): Point {
	if (view === "side")
		return choose<Point>(
			[x + 6 + step * side * 2, y + 13],
			[isHurt, [x + 12, y + 2]],
			[isTired, [x + 7, y + 14]],
			[thrust < 0, [x + 9 + side * 5, y - 30 - frame]],
			[thrust > 0, [x + 17 + frame * 2, y - 3 + frame * 3]],
		);
	let strike: Point =
		view === "up"
			? [x + side * 20, y - 14 - frame * 4]
			: [x + side * (14 - frame * 2), y + 9 + frame * 3];
	return choose<Point>(
		[x + side * 21, y + 13 + step * side],
		[isHurt, [x + side * 23, y + 3]],
		[isTired, [x + side * 20, y + 15]],
		[thrust < 0, [x + side * 14, y - 30 - frame]],
		[thrust > 0, strike],
	);
}

/** A boot with a heel and a thick sole, turned to where it looks. */
function drawBoot(figure: Figure, [x, y]: Point, isSide: boolean): void {
	let toe = isSide ? 9.4 : 7;
	let heel = isSide ? -5 : -7;
	figure.draw(
		flat(
			[
				[x - 4.6, y - 6],
				[x + 4.6, y - 6],
				[x + (isSide ? 4.6 : 5), y - 3],
				[x + toe - 1, y - 2],
				[x + toe, y + 3],
				[x + heel, y + 3],
				[x + (isSide ? heel : -5), y - 3],
			],
			"k",
		),
		flat(
			[
				[x + heel, y + 1],
				[x + toe, y + 1],
				[x + toe, y + 3],
				[x + heel, y + 3],
			],
			"K",
		),
	);
}

/** Its two legs, thick at the thigh and gathered at the knee, one of them off the floor as it takes a step. */
function drawLegs(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let foot: Point = [
			FEET[0] + side * (isSide ? 4 : 9) + (isSide ? stride * 4 : 0),
			FEET[1] - 3 - Math.max(0, stride) * 2,
		];
		let hip: Point = [x + side * (isSide ? 2 : 7), y + 10];
		let knee: Point = [
			(hip[0] + foot[0]) / 2 + (isSide ? 2 : side * 1.4),
			(hip[1] + foot[1]) / 2 + 0.6,
		];
		figure.draw(shaped([hip, knee, [foot[0], foot[1] - 5]], [7, 4.6, 3.8], "nN"));
		drawBoot(figure, foot, isSide);
	}
}

/** Draws it in a moment. */
function drawCyclops(moment: Moment): Figure {
	let { frame, isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let isLifting = thrust < 0 && !isHurt;
	let [x, y] = [FEET[0] + (isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0), 46 + sink];
	let arm = (side: number): void => {
		let shoulder: Point = [x + side * (isSide ? 1 : 14.4), y - 7];
		let bend: Point = isSide
			? choose<Point>([-4, 1], [isLifting, [7, 3]], [thrust > 0, [0, 4]])
			: [side * (isLifting ? 9 : 4), isLifting ? 4 : -1];
		drawArm(figure, shoulder, handOf([x, y], side, moment), bend, isSide ? -1 : side);
	};
	let isReachingAway = view === "up" && thrust > 0;
	if (isSide) arm(-1);
	drawLegs(figure, [x, y], moment);
	if (isReachingAway) for (let side of [-1, 1]) arm(side);
	drawBody(figure, [x, y], moment);
	let head: Point = [
		x + (isSide ? 3 : 0),
		y - 17 + (isTired ? 3 : 0) + (thrust > 0 && !isReachingAway ? 1 : 0),
	];
	if (isSide && isLifting) arm(1);
	figure.head([head[0], y - 7], () => drawHead(figure, head, moment));
	if (isLifting) drawStone(figure, [x + (isSide ? 9 : 0), y - 44 - frame], isSide ? 15 : 20);
	if (isSide && !isLifting) arm(1);
	else if (!isSide && !isReachingAway) for (let side of [-1, 1]) arm(side);
	return figure;
}

/** The Cyclops of the city of bronze. */
export const COMMON_CYCLOPS: StyleCreature = {
	head: 58,
	thrown: { "torn-stone": "fortress/common-cyclops-stone" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2,
		rest: "back",
		draw: drawCyclops,
		palettes: coatsOf({
			a: "#f8a078",
			b: "#d06448",
			c: "#883c3c",
			d: "#b07848",
			e: "#805030",
			f: "#4c2c28",
			h: "#50283c",
			i: "#fff0c8",
			m: "#fff0d0",
			M: "#d0b890",
			q: "#8c7868",
			n: "#6088a8",
			N: "#385070",
			k: "#583038",
			K: "#38202c",
			Y: "#ffe080",
			z: "#d89838",
			r: "#e8dcc0",
			R: "#b0a490",
			U: "#787068",
			x: "#38b0e8",
		}),
	},
};
