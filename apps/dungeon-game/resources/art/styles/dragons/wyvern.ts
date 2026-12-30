/**
 * The Wyvern: two legs, two wings and a tail longer than all the rest, with a sting at its end. The sting curls
 * over its back and drips before it flies over somebody, so its mouth is the side to stand on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { ownCoatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** The size of its picture, the middle of it, and the floor under it as it flies. */
const SIZE = { width: 68, height: 60 } as const;
const MIDDLE = 34;
const FEET = 46;
const LIFT = 8;

/** A place moved by some pixels across, to a side, and down. */
function moved([x, y]: Point, side: number, across: number, down: number): Point {
	return [x + side * across, y + down];
}

/** One of its wings: a thick arm and a broad skin with two scallops, up as it rises and down as it beats. */
function drawWing(figure: Figure, root: Point, side: number, up: number, isFar = false): void {
	let wrist = moved(root, side, 11, -8 * up - 1);
	let tip = moved(root, side, 24, -9 * up - 1);
	let fold = moved(root, side, 17, 1 - 2 * up);
	let skin = [
		wrist,
		tip,
		fold,
		moved(root, side, 16, 9 - 3 * up),
		moved(root, side, 9, 5 - up),
		moved(root, side, 5, 10 - up),
		root,
	];
	figure.draw(
		flat(skin, isFar ? "f" : "e"),
		flat([root, wrist, tip, fold], isFar ? "e" : "d"),
		limb([root, wrist, tip], 2.4, 1.2, isFar ? "bc" : "ab"),
	);
	figure.draw(
		flat([moved(wrist, side, -2, 0), moved(wrist, side, 0, -5), moved(wrist, side, 2, 0)], "h"),
	);
}

/** Its tail, as thick as a leg up to its end, with the bright bulb and the hook of its sting. */
function drawTail(
	figure: Figure,
	places: ReadonlyArray<Point>,
	aim: Point,
	isReady: boolean,
): void {
	let [x, y] = places.at(-1)!;
	let [across, down] = aim;
	let size = isReady ? 4.4 : 3.6;
	let line = curve(places);
	let last = line.length - 1;
	let fins = line.slice(1, last).flatMap(([left, top], index) => {
		if (index % 3 !== 1) return [];
		let [toX, toY] = line[Math.min(last, index + 3)]!;
		let run = Math.hypot(toX - left, toY - top) || 1;
		let way = places[1]![0] < places[0]![0] ? 1 : -1;
		let tall = 10.6 - index * 0.4;
		let peak: Point = [
			left - ((toY - top) / run) * tall * way,
			top + ((toX - left) / run) * tall * way,
		];
		return [flat([line[index]!, peak, [toX, toY]], "e")];
	});
	figure.draw(...fins);
	figure.draw(
		shaped(
			line,
			line.map((_, index) => 5.8 - 4 * (index / last) ** 0.8),
			"abc",
		),
	);
	figure.draw(
		flat(
			[
				[x - down * 3, y + across * 3],
				[x + across * (size + 6), y + down * (size + 6)],
				[x + down * 3, y - across * 3],
			],
			"h",
		),
	);
	figure.draw(ball(x, y, size, size, "gG"));
	if (isReady) figure.mark(ball(x - 1.4, y - 1.4, 1.4, 1.3, "w"));
}

/** A foot of three thick toes that end in claws. */
function drawTalon(figure: Figure, [x, y]: Point, ahead: number, isBack: boolean): void {
	figure.draw(
		flat(
			[
				[x - 2.4, y - 2.4],
				[x + 2.4, y - 2.4],
				[x + 4.8 + ahead, y + 0.6],
				[x + 4.8 + ahead, y + 2.4],
				[x - 4.8 + ahead, y + 2.4],
				[x - 4.8 + ahead, y + 0.6],
			],
			"b",
		),
	);
	if (!isBack)
		figure.mark(pixels(["hh.hh.hh", ".h..h..h"], Math.round(x - 4 + ahead), Math.round(y + 1)));
}

/** Its two legs, as those of a hawk: a round thigh, a thin shank bent backwards, and talons; it folds them to sting. */
function drawLegs(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let isSide = view === "side";
	let folded = Math.max(0, thrust) * 3;
	for (let side of [-1, 1]) {
		let hip: Point = [x + side * (isSide ? 3 : 5), y - 1];
		let foot: Point = [hip[0] + (isSide ? -folded : side) + step * side * 1.4, y + 8 - folded];
		let hock = isSide ? -3 : side * 1.6;
		figure.draw(
			shaped(
				[
					hip,
					[hip[0] + (isSide ? 1.4 : side), hip[1] + 3 - folded * 0.4],
					[(hip[0] + foot[0]) / 2 + hock, hip[1] + 6 - folded * 0.7],
					foot,
				],
				[4.8, 4.4, 1.9, 1.7],
				isSide && side > 0 ? "c" : "bc",
			),
		);
		drawTalon(figure, foot, isSide ? 1.4 : 0, view === "up");
	}
}

/** Its two horns, swept back. */
function drawHorns(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x + 1, y - 5],
					[x - 11, y - 9],
					[x - 5, y + 0.6],
				],
				"h",
			),
		);
		return;
	}
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 2, y - 4],
					[x + side * 9, y - 12],
					[x + side * 7.4, y],
				],
				"h",
			),
		);
}

/** Its head, the largest thing of it but its wings: a heavy brow, a blunt muzzle and two horns. */
function drawHead(figure: Figure, [x, y]: Point, { isHurt, isTired, view }: Moment): void {
	let isShut = isHurt || isTired;
	drawHorns(figure, [x, y], view);
	if (view === "up") {
		figure.draw(ball(x, y, 8, 6.8, "abc"));
		figure.mark(
			flat(
				[
					[x - 2, y + 5],
					[x, y - 5],
					[x + 2, y + 5],
				],
				"e",
			),
		);
		return;
	}
	if (view === "side") {
		figure.draw(
			ball(x, y, 7.4, 6.4, "abc"),
			limb(
				[
					[x + 3, y + 2],
					[x + 9, y + 2.8],
				],
				4,
				3.2,
				"abc",
			),
		);
		figure.mark(
			limb(
				[
					[x + 4, y + 4.4],
					[x + 11, y + 4.4],
				],
				0.6,
				0.6,
				"o",
			),
			pixels(["oo"], Math.round(x + 9), Math.round(y + 1)),
		);
		figure.mark(
			pixels(
				isShut ? ["....", "oooo"] : ["ooo.", "xxoo", "xxo."],
				Math.round(x + 1),
				Math.round(y - 3),
			),
		);
		return;
	}
	figure.draw(ball(x, y, 8.4, 6.6, "abc"), ball(x, y + 4.4, 5.6, 4, "ab"));
	figure.mark(
		pixels(["o....o", "......", "oooooo", "w....w"], Math.round(x - 3), Math.round(y + 3)),
	);
	figure.mark(
		pixels(
			isShut ? ["..........", "oooo..oooo"] : ["oo......oo", "xooo..ooox", "xxo....oxx"],
			Math.round(x - 5),
			Math.round(y - 3),
		),
	);
}

/** Its body, round and with a pale belly; from behind, the plates of its back. */
function drawBody(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	if (view === "side") {
		figure.draw(
			limb(
				[
					[x - 6, y + 2],
					[x + 4, y - 1],
				],
				7,
				7.6,
				"abc",
			),
		);
		figure.mark(
			limb(
				[
					[x - 3, y + 5.4],
					[x + 6, y + 3.6],
				],
				2,
				3,
				"yY",
			),
		);
		return;
	}
	figure.draw(ball(x, y, 9, 8.6, "abc"));
	if (view === "down") {
		figure.mark(ball(x, y + 2, 5.6, 6, "yY"));
		return;
	}
	for (let down of [-2, 4])
		figure.mark(
			flat(
				[
					[x - 3, y + down + 1],
					[x, y + down - 4.6],
					[x + 3, y + down + 1],
				],
				"e",
			),
		);
}

/** How high its wings are: beating as it flies, high before the sting, and swept as it lands. */
function wingsOf({ frame, isHurt, isTired, thrust }: Moment): number {
	return choose(
		frame % 2 === 0 ? 1 : 0.2,
		[isTired, -0.4 - (frame % 2) * 0.2],
		[isHurt, 0.5],
		[thrust < 0, 1.3],
		[thrust > 0, 0.6 - thrust * 0.6],
	);
}

/** The places of its tail from its side, and the way its sting points. */
function sideTailOf([x, y]: Point, { frame, isHurt, isTired, thrust }: Moment): [Point[], Point] {
	let sway = (frame % 2) * 1.6;
	return choose<[Point[], Point]>(
		[
			[
				[x - 8, y + 3],
				[x - 17, y + 6],
				[x - 23, y + 1],
				[x - 23, y - 6 + sway],
			],
			[-0.5, -0.86],
		],
		[
			isTired,
			[
				[
					[x - 8, y + 4],
					[x - 15, y + 9],
					[x - 23, y + 10],
				],
				[-1, 0.1],
			],
		],
		[
			isHurt,
			[
				[
					[x - 8, y + 3],
					[x - 17, y + 8],
					[x - 24, y + 5],
				],
				[-1, -0.2],
			],
		],
		[
			thrust < 0,
			[
				[
					[x - 8, y + 2],
					[x - 20, y + 1],
					[x - 21, y - 14],
					[x - 9, y - 21],
					[x + 1, y - 19],
				],
				[0.94, 0.34],
			],
		],
		[
			thrust > 0,
			[
				[
					[x - 8, y + 4],
					[x - 15, y + 12],
					[x - 3, y + 16],
					[x + 4 + thrust * 8, y + 13],
				],
				[1, 0],
			],
		],
	);
}

/** It from its side, facing right. */
function drawSide(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust } = moment;
	let up = wingsOf(moment);
	let isCurled = thrust < 0 && !isHurt;
	let sting = Math.max(0, thrust);
	let [tail, aim] = sideTailOf([x, y], moment);
	drawWing(figure, [x + 3, y - 7], -0.8, up + 0.5, true);
	if (!isCurled) drawTail(figure, tail, aim, sting > 0);
	drawLegs(figure, [x - 2, y + 5], moment);
	let head: Point = [
		x + 13 + sting * 2 - (isCurled ? 2 : 0),
		y - 8 + (isTired ? 8 : 0) + sting * 3,
	];
	figure.draw(limb([[x + 3, y - 1], head], 7.4, 3.6, "abc"));
	drawBody(figure, [x, y], "side");
	drawWing(figure, [x, y - 4], -1, up);
	if (isCurled) drawTail(figure, tail, aim, true);
	figure.head([x + 9, y - 3], () => drawHead(figure, head, moment));
}

/** The places of its tail from the front or from behind, and the way its sting points. */
function facingTailOf(
	[x, y]: Point,
	{ frame, isHurt, isTired, thrust, view }: Moment,
): [Point[], Point] {
	let sway = (frame % 2) * 1.4;
	let isUp = view === "up";
	let isCurled = thrust < 0 && !isHurt;
	return choose<[Point[], Point]>(
		[
			[
				[x, y + 5],
				[x + 7, y + 12],
				[x + 15, y + 11],
				[x + 19, y + 5 + sway],
			],
			[0.4, -0.9],
		],
		[
			isTired,
			[
				[
					[x, y + 5],
					[x + 6, y + 12],
					[x + 18, y + 13],
				],
				[1, 0],
			],
		],
		[
			isCurled && isUp,
			[
				[
					[x, y + 5],
					[x + 12, y + 7],
					[x + 15, y - 8],
					[x + 3, y - 17],
				],
				[-0.5, -0.86],
			],
		],
		[
			isCurled,
			[
				[
					[x + 2, y],
					[x + 15, y - 6],
					[x + 13, y - 22],
					[x + 1, y - 25],
				],
				[-0.86, 0.5],
			],
		],
		[
			thrust > 0 && isUp,
			[
				[
					[x, y + 5],
					[x + 10, y + 7],
					[x + 15, y - 6],
					[x + 12, y - 15 - thrust * 5],
				],
				[0, -1],
			],
		],
		[
			thrust > 0,
			[
				[
					[x + 3, y + 4],
					[x + 17, y + 4],
					[x + 19, y + 12],
					[x + 10, y + 14 + thrust * 2],
				],
				[-0.8, 0.6],
			],
		],
	);
}

/** It from the front or from behind, with its wings to both sides. */
function drawFacing(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isUp = view === "up";
	let up = wingsOf(moment);
	let [places, aim] = facingTailOf([x, y], moment);
	let tail = () => drawTail(figure, places, aim, thrust !== 0 && !isHurt);
	let lunge = Math.max(0, thrust) * (isUp ? -2 : 2);
	let head: Point = [x, y - 10 + (isTired ? 5 : 0) + lunge];
	let top = () => figure.head([x, y - 5], () => drawHead(figure, head, moment));
	if (isUp) top();
	else tail();
	for (let side of [-1, 1]) drawWing(figure, [x + side * 6, y - 4], side, up);
	drawLegs(figure, [x, y + 6], moment);
	drawBody(figure, [x, y], view);
	if (isUp) tail();
	else top();
}

/** It on the floor, on its belly, with a wing over it and its sting loose behind. */
function drawFallen(figure: Figure, moment: Moment): void {
	let way = moment.view === "up" ? -1 : 1;
	let [x, y]: Point = [MIDDLE, FEET + LIFT - 7];
	let tail: Point[] = [
		[x - way * 6, y + 2],
		[x - way * 15, y + 3],
		[x - way * 23, y + 1],
	];
	drawTail(figure, tail, [-way, 0.2], false);
	drawWing(figure, [x + way * 2, y - 4], way * 0.7, 1, true);
	figure.draw(
		limb(
			[
				[x - way * 5, y],
				[x + way * 6, y],
			],
			7,
			6.6,
			"abc",
		),
	);
	drawWing(figure, [x + way * 2, y - 3], -way, 0.5);
	figure.head([x + way * 8, y], () =>
		drawHead(figure, [x + way * 14, y], { ...moment, view: way > 0 ? "side" : "up" }),
	);
}

/** Draws it in a moment. */
function drawWyvern(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	if (pose === "fall" && frame === 1) {
		drawFallen(figure, moment);
		return figure;
	}
	let ahead = view === "side" ? Math.max(0, thrust) * 3 - (isHurt ? 3 : 0) : 0;
	let bob = sink * 0.8 + (isTired ? 3 : 0);
	let at: Point = [MIDDLE + ahead - (view === "side" ? 2 : 0), FEET - 15 + bob];
	if (view === "side") drawSide(figure, at, moment);
	else drawFacing(figure, at, moment);
	return figure;
}

/** The Wyvern. */
export const WYVERN: StyleCreature = {
	head: 41,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FEET],
		shadow: 1.4,
		lift: LIFT,
		rest: null,
		draw: drawWyvern,
		palettes: ownCoatsOf({
			a: "#c4bcf0",
			b: "#7c70b8",
			c: "#423874",
			d: "#ff94b0",
			e: "#dc4c7c",
			f: "#8c2858",
			h: "#fff0cc",
			g: "#ccff58",
			G: "#70b830",
			y: "#ffe8c4",
			Y: "#d4a898",
			x: "#ffdc48",
		}),
	},
};
