/**
 * The five heads of Tiamat, seen from a side, from the front and from behind, and the horned crown that floats over the
 * one about to strike. Each head has the horns, the frill and the jaw of its own element.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HeadPose, TiamatView } from "~/app/services/game/tiamat/poses";

import type { Place } from "../../creatures/bosses/great";
import type { Point, Shape } from "../../creatures/figure";
import type { LargeFigure } from "../../creatures/large-figure";

import { eyeOf, turned } from "../../creatures/bosses/great";
import { ball, curve, flat, limb } from "../../creatures/figure";

import type { Coat } from "./parts";

import { COATS } from "./parts";

/** A head to draw: which one, where, in what pose, and the side it is seen from. */
export interface HeadLook {
	index: number;
	at: Point;
	pose: HeadPose;
	view: TiamatView;
	/** How far it turns seen from a side, in degrees, and the side it looks to: 1 or -1. */
	turn?: number;
	way?: number;
}

/** How a head is held: how far its jaws are apart, and how far its nose points down, in degrees. */
const HELD: Readonly<Record<HeadPose, { gape: number; pitch: number }>> = {
	rest: { gape: 0, pitch: 6 },
	signal: { gape: 7, pitch: -16 },
	strike: { gape: 11, pitch: 8 },
	hurt: { gape: 2.4, pitch: -14 },
	tired: { gape: 2, pitch: 24 },
};

/** The measures of each head: its snout from the side, and its face from the front. */
const SIZES = [
	{ long: 24, deep: 6.4, wide: 8.6, low: 7 },
	{ long: 29, deep: 4.2, wide: 5.8, low: 9.4 },
	{ long: 23, deep: 4.8, wide: 6.4, low: 7 },
	{ long: 22, deep: 7, wide: 9, low: 7 },
	{ long: 25, deep: 4.8, wide: 6.6, low: 8 },
] as const;

/** Draws a part of a head from its place and its colors. */
type DrawPart = (figure: LargeFigure, on: Place, coat: Coat) => void;

/** What does not take part in every head. */
function nothing(): void {}

/** A line of a color over a fin, which is one of its ribs. */
function rib(from: Point, to: Point, key: string): Shape {
	return limb([from, to], 0.9, 0.7, key);
}

/** The far horn of each head from the side. */
const FAR_HORNS: ReadonlyArray<DrawPart> = [
	(figure, on, { horns }) =>
		void figure.draw(limb([on(3, -7), on(-1, -16), on(5, -25)], 3.2, 0.8, horns[1]!)),
	nothing,
	(figure, on, { horns }) =>
		void figure.draw(
			flat([on(4, -7), on(4, -21), on(-1, -7)], horns[1]!),
			flat([on(-2, -7), on(-6, -20), on(-8, -4)], horns[1]!),
		),
	nothing,
	(figure, on, { horns }) =>
		void figure.draw(
			limb([on(3, -7), on(4, -15), on(11, -22)], 2, 1.1, horns[1]!),
			limb([on(4, -14), on(-1, -20)], 1.5, 1, horns[1]!),
		),
];

/** What grows behind the jaw of each head from the side. */
const SIDE_FRILLS: ReadonlyArray<DrawPart> = [
	nothing,
	(figure, on, { frill, tones }) => {
		let edge = [
			on(2, -5),
			on(-9, -20),
			on(-13, -11),
			on(-22, -13),
			on(-17, -3),
			on(-24, 3),
			on(-14, 5),
			on(-15, 13),
			on(0, 7),
		];
		figure.draw(
			flat(edge, frill),
			rib(on(0, -3), on(-10, -17), tones[1]!),
			rib(on(-1, 0), on(-20, -11), tones[1]!),
			rib(on(-1, 3), on(-21, 3), tones[1]!),
		);
	},
	(figure, on, { frill }) =>
		void figure.draw(
			flat([on(0, -3), on(-15, -5), on(-9, 1), on(-17, 8), on(-7, 7), on(-8, 14), on(2, 8)], frill),
		),
	(figure, on, { frill }) =>
		void figure.draw(
			flat([on(0, 0), on(-14, 1), on(-9, 5), on(-15, 11), on(-7, 10), on(-5, 16), on(3, 8)], frill),
		),
	(figure, on, { frill }) =>
		void figure.draw(
			flat(
				[on(0, -4), on(-13, -9), on(-9, -1), on(-18, 3), on(-9, 6), on(-11, 14), on(1, 8)],
				frill,
			),
		),
];

/** The near horn of each head from the side, over its face. */
const NEAR_HORNS: ReadonlyArray<DrawPart> = [
	(figure, on, { horns }) =>
		void figure.draw(limb([on(-1, -7), on(-7, -16), on(-2, -27)], 4, 0.9, horns)),
	(figure, on, { frill, tones }) =>
		void figure.draw(
			flat([on(6, -7), on(-4, -15), on(-15, -20), on(-10, -11), on(-12, -4), on(-3, -4)], frill),
			limb([on(4, -6), on(-13, -18)], 1, 0.7, tones[1]!),
		),
	(figure, on, { horns }) =>
		void figure.draw(
			flat([on(9, -6), on(9, -16), on(3, -8)], horns[0]!),
			flat([on(3, -7), on(-1, -26), on(-5, -7)], horns[0]!),
			flat([on(-5, -6), on(-14, -20), on(-10, -1)], horns[0]!),
		),
	(figure, on, { horns }) => {
		let ram = curve([on(1, -7), on(-9, -14), on(-18, -7), on(-15, 4), on(-6, 6), on(-3, 0)]);
		figure.draw(limb(ram, 4.6, 1.2, horns));
	},
	(figure, on, { belly, horns, seam }) => {
		figure.draw(
			limb([on(-2, -7), on(-6, -16), on(-3, -27)], 2.6, 1.3, horns),
			limb([on(-6, -15), on(-14, -20)], 2, 1.2, horns),
			limb([on(-5, -20), on(3, -20)], 1.6, 1, horns),
			...[on(-3, -28), on(-15, -21), on(4, -20)].map(([x, y]) =>
				ball(x, y, 2.6, 2.6, belly + seam),
			),
		);
	},
];

/** The horns and the frill at a side of each head from the front, told from its middle out. */
const FACING_SIDES: ReadonlyArray<DrawPart> = [
	(figure, on, { horns }) =>
		void figure.draw(limb([on(6, -6), on(13, -13), on(10, -26)], 4, 0.9, horns)),
	(figure, on, { frill, tones }) => {
		let edge = [
			on(5, -6),
			on(17, -20),
			on(18, -10),
			on(28, -8),
			on(21, 0),
			on(26, 9),
			on(15, 6),
			on(5, 8),
		];
		figure.draw(
			flat(edge, frill),
			rib(on(7, -3), on(17, -17), tones[1]!),
			rib(on(7, 0), on(25, -7), tones[1]!),
			rib(on(7, 3), on(23, 7), tones[1]!),
		);
	},
	(figure, on, { frill, horns }) =>
		void figure.draw(
			flat([on(6, 0), on(19, -3), on(13, 3), on(19, 11), on(6, 8)], frill),
			flat([on(5, -7), on(17, -20), on(10, -2)], horns[0]!),
			flat([on(1, -8), on(7, -26), on(8, -6)], horns[0]!),
		),
	(figure, on, { frill, horns }) => {
		let ram = curve([on(5, -8), on(16, -14), on(23, -5), on(19, 6), on(12, 5)]);
		figure.draw(
			flat([on(5, 2), on(15, 5), on(11, 8), on(14, 15), on(4, 9)], frill),
			limb(ram, 4.6, 1.3, horns),
		);
	},
	(figure, on, { belly, frill, horns, seam }) =>
		void figure.draw(
			flat([on(6, -4), on(19, -7), on(15, 0), on(20, 7), on(6, 8)], frill),
			limb([on(5, -7), on(10, -16), on(8, -27)], 2.6, 1.3, horns),
			limb([on(10, -15), on(18, -20)], 2, 1.2, horns),
			limb([on(9, -20), on(3, -23)], 1.5, 1, horns),
			...[on(8, -28), on(19, -21)].map(([x, y]) => ball(x, y, 2.6, 2.6, belly + seam)),
		),
];

/** The eye of a head, in its own color. */
function eyesOf(on: Place, pose: HeadPose, { eyes }: Coat, size = 1): Shape[] {
	let isShut = pose === "tired";
	let mood = { isHurt: pose === "hurt", isTired: isShut };
	return eyeOf(on, mood, size).map((shape) => {
		let own: Shape = (x, y) => {
			let key = shape(x, y);
			return key === "x" ? eyes : key;
		};
		return shape.box === undefined ? own : Object.assign(own, { box: shape.box });
	});
}

/** The curls of the beard of the red head, in rows that get narrower. */
function curls(
	rows: ReadonlyArray<number>,
	{ tones }: { tones: string },
	placeOf: (row: number, index: number, count: number) => Point,
): Shape[] {
	return rows.flatMap((count, row) =>
		Array.from({ length: count }, (_, index) =>
			ball(...placeOf(row, index, count), 3.1, 2.8, tones),
		),
	);
}

/** A head from a side. */
function drawSideHead(
	figure: LargeFigure,
	{ at, index, pose, turn = 0, way = 1 }: HeadLook,
	coat: Coat,
): void {
	let { gape, pitch } = HELD[pose];
	let { deep, long } = SIZES[index]!;
	let on = turned(at, pitch + turn, way);
	FAR_HORNS[index]!(figure, on, coat);
	SIDE_FRILLS[index]!(figure, on, coat);
	let jaw = [on(-1, 5), on(long * 0.45, 6.5 + gape * 0.6), on(long - 3, 4.6 + gape)];
	let mouth = [on(4, 3), on(long, 3), on(long - 3, 4 + gape * 0.86), on(7, 6 + gape * 0.5)];
	figure.draw(
		limb(jaw, 5, deep * 0.62, coat.tones.slice(1)),
		...(gape > 1 ? [flat(mouth, "m")] : []),
	);
	if (index === 0 && pose !== "tired")
		figure.draw(
			...curls([3, 3, 2], { tones: "45" }, (row, curl) =>
				on(4 + curl * 5.2 + row * 1.6, 10.6 + row * 4.6 + gape * 0.62),
			),
		);
	let teeth = [0.62, 0.82].map((share) =>
		flat(
			[
				on(long * share - 1.4, 4.6 + gape * 0.9),
				on(long * share + 1.4, 4.6 + gape * 0.9),
				on(long * share, 0.8 + gape * 0.9),
			],
			"w",
		),
	);
	if (gape > 2) figure.mark(...teeth);
	if (pose === "signal")
		figure.mark(
			ball(...on(long * 0.72, 5), 4.4, 4, coat.breath),
			ball(...on(long * 0.72, 5), 2.2, 2, "w"),
		);
	figure.draw(
		ball(...on(0, 0), 10.6, 9.2, coat.tones),
		limb([on(5, -0.2), on(long * 0.62, 1), on(long - 1, 0.8)], 7.2, deep, coat.tones),
	);
	let fangs = [0.58, 0.86].map((share) =>
		flat(
			[on(long * share - 1.5, deep), on(long * share + 1.5, deep), on(long * share, deep + 5)],
			"w",
		),
	);
	figure.mark(...fangs, ball(...on(long + deep * 0.3, -1.6), 1.2, 1, "o"));
	let whisker = [on(long - 3, 5), on(long - 6, 13 + gape * 0.4), on(long - 1, 19 + gape * 0.4)];
	if (index === 1) figure.mark(limb(whisker, 1.2, 0.6, coat.belly));
	figure.mark(...eyesOf((along, down) => on(6.6 + along * 0.92, -2.6 + down * 0.92), pose, coat));
	NEAR_HORNS[index]!(figure, on, coat);
}

/** The crest on the brow of the white head, which shows from the front and from behind. */
function crest([x, y]: Point, tall: number, { horns }: Coat): Shape {
	let corners: Point[] = [
		[x - 3.4, y - 7],
		[x, y - tall],
		[x + 3.4, y - 7],
	];
	return flat(corners, horns[0]!);
}

/** The horns and the frill of a head at both of its sides, seen from the front or from behind. */
function drawSides(figure: LargeFigure, index: number, [x, y]: Point, coat: Coat): void {
	for (let side of [-1, 1]) {
		let on: Place = (out, down) => [x + side * out, y + down];
		let horns = side < 0 ? coat.horns : coat.horns[1]!;
		FACING_SIDES[index]!(figure, on, { ...coat, horns });
	}
}

/** A head from behind. */
function drawNape(figure: LargeFigure, { at, index }: HeadLook, coat: Coat): void {
	let [x, y] = at;
	drawSides(figure, index, at, coat);
	figure.draw(ball(x, y - 1, 11, 10.4, coat.tones));
	if (index === 2) figure.draw(crest(at, 25, coat));
	let plates = [
		[4, 5],
		[-1, 4],
		[-6, 3],
	] as const;
	figure.draw(
		...plates.map(([down, wide]) => {
			let corners: Point[] = [
				[x - wide, y + down - 3],
				[x, y + down + 4],
				[x + wide, y + down - 3],
				[x, y + down - 1],
			];
			return flat(corners, coat.frill);
		}),
	);
}

/** A head from the front. */
function drawFacingHead(figure: LargeFigure, { at, index, pose }: HeadLook, coat: Coat): void {
	let [x, y] = at;
	let { gape, pitch } = HELD[pose];
	let down = pitch > 20 ? 2 : 0;
	let { wide } = SIZES[index]!;
	let low = SIZES[index]!.low + down;
	drawSides(figure, index, at, coat);
	if (index === 2) figure.draw(crest(at, 27, coat));
	figure.draw(
		ball(x, y + low + 2 + gape * 0.55, wide * 0.8, 3 + gape * 0.42, coat.tones.slice(1)),
		...(gape > 1 ? [ball(x, y + low + 1.4 + gape * 0.5, wide * 0.6, 1 + gape * 0.4, "m")] : []),
	);
	if (pose === "signal")
		figure.mark(
			ball(x, y + low + 5, wide * 0.5, 2.4, coat.breath),
			ball(x, y + low + 5, wide * 0.24, 1.2, "w"),
		);
	if (index === 0)
		figure.draw(
			...curls([4, 3, 2], { tones: "45" }, (row, curl, count) => [
				x + (curl - (count - 1) / 2) * 5,
				y + low + 7 + row * 4.4 + gape * 0.86,
			]),
		);
	figure.draw(
		ball(x, y - 1 + down * 0.5, 11, 9.4, coat.tones),
		ball(x, y + low - 2, wide, 5.6, coat.tones),
	);
	let fangs = [-1, 1].map((side) => {
		let corners: Point[] = [
			[x + side * wide * 0.36, y + low + 2.6],
			[x + side * wide * 0.82, y + low + 1.6],
			[x + side * wide * 0.6, y + low + 7],
		];
		return flat(corners, "w");
	});
	figure.mark(
		ball(x - wide * 0.34, y + low - 3.4, 1.1, 0.9, "o"),
		ball(x + wide * 0.34, y + low - 3.4, 1.1, 0.9, "o"),
		...fangs,
	);
	for (let side of [-1, 1]) {
		let whisker: Point[] = [
			[x + side * 5, y + low],
			[x + side * 9, y + low + 7],
			[x + side * 6, y + low + 13],
		];
		if (index === 1) figure.mark(limb(whisker, 1.2, 0.6, coat.belly));
		figure.mark(...eyesOf(turned([x + side * 5.4, y - 2.4 + down], -14, -side), pose, coat, 0.84));
	}
}

/** Draws one of her heads. */
export function drawHead(figure: LargeFigure, look: HeadLook): void {
	let coat = COATS[look.index]!;
	if (look.view === "side") drawSideHead(figure, look, coat);
	else if (look.view === "up") drawNape(figure, look, coat);
	else drawFacingHead(figure, look, coat);
}

/** Draws the horned crown of the queen, with rays around it while the head under it gathers its breath. */
export function drawCrown(figure: LargeFigure, [x, y]: Point, isLit: boolean): void {
	let rays = [-70, -35, 0, 35, 70].map((degrees) => {
		let turn = (degrees * Math.PI) / 180;
		let to = (far: number): Point => [x + Math.sin(turn) * far, y - 3 - Math.cos(turn) * far];
		return limb([to(15), to(21)], 1.5, 0.7, "g");
	});
	if (isLit) figure.mark(...rays);
	for (let side of [-1, 1]) {
		let horn: Point[] = [
			[x + side * 6, y + 1],
			[x + side * 13, y - 3],
			[x + side * 11, y - 11],
		];
		figure.draw(limb(horn, 2.2, 0.8, "hH"));
	}
	let block = (half: number, top: number, bottom: number, key: string) => {
		let corners: Point[] = [
			[x - half, y + bottom],
			[x - half, y + top],
			[x + half, y + top],
			[x + half, y + bottom],
		];
		return flat(corners, key);
	};
	figure.draw(block(9, -3, 4, "h"), block(6, -8, -2, "h"), block(3, -13, -7, "h"));
	figure.mark(
		block(9, 1.6, 4, "H"),
		block(6, -5, -3, "g"),
		ball(x, y - 1, 2.4, 2.2, "t"),
		ball(x, y - 9.4, 1.8, 1.8, "l"),
	);
}
