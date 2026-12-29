/**
 * The Spellbook: a heavy book that flies by flapping its covers, with one eye on the front and a clasp it bites
 * with. The page it opens at glows with what it is about to throw: fire, ice or wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its picture, the middle of it, and the floor under it as it flies. */
const SIZE = { width: 40, height: 44 } as const;
const MIDDLE = 20;
const FEET = 28;
const LIFT = 12;

/** What each page glows with, from its light to its shade, and the sign written on it. */
const PAGES = [
	{ light: "h", dark: "H", sign: ["..#..", ".##..", ".###.", "#####", "##.##", ".###."] },
	{ light: "i", dark: "I", sign: ["#.#.#", ".###.", "##.##", ".###.", "#.#.#", "....."] },
	{ light: "v", dark: "V", sign: [".###.", "#...#", "..#.#", ".#..#", "..##.", "....."] },
] as const;

/** How far its covers are from shut: a flutter while it flies, and wide for a page. */
function openOf({ frame, isHurt, isTired, pose, thrust }: Moment): number {
	return choose(
		(frame % 2) * 0.3,
		[isHurt, 0.4],
		[isTired, 0.24 + (frame % 2) * 0.1],
		[pose === "signal", 0.75 - thrust * 0.1],
		[pose === "attack", 0.9 + thrust * 0.2],
	);
}

/** The eye on its cover, that watches, squints from a blow or closes. */
function drawEye(figure: Figure, [x, y]: Point, { isHurt, isTired }: Moment, wide: number): void {
	figure.mark(ball(x, y, wide + 1.2, 4, "yY"));
	if (isHurt || isTired) {
		figure.mark(ball(x, y, wide, 2.8, "b"));
		figure.mark(
			limb(
				[
					[x - wide + 0.6, y + (isTired ? 1 : 0)],
					[x + wide - 0.6, y + (isTired ? 1 : 0)],
				],
				0.6,
				0.6,
				"o",
			),
		);
		return;
	}
	figure.mark(
		ball(x, y, wide, 2.9, "w"),
		ball(x + 0.3, y, Math.min(1.7, wide * 0.6), 2, "x"),
		ball(x + 0.3, y, 0.7, 1.3, "o"),
	);
}

/** Metal corners on a cover, by its corners. */
function drawCorners(figure: Figure, corners: ReadonlyArray<Point>, [x, y]: Point): void {
	for (let [across, down] of corners)
		figure.mark(
			flat(
				[
					[across, down],
					[across + Math.sign(x - across) * 3.4, down],
					[across, down + Math.sign(y - down) * 3.4],
				],
				"y",
			),
		);
}

/** The clasp under the eye, whose teeth bite the edge of the pages. */
function drawClasp(figure: Figure, x: number, y: number, isOpen: boolean): void {
	figure.mark(
		pixels(
			["YyyyyyyyyyY", "owowowowowo", isOpen ? "orrrrrrrrro" : "YoYoYoYoYoY"],
			Math.round(x - 5.5),
			Math.round(y),
		),
	);
}

/** It shut, or nearly: its front, or its back from behind, with the edge of its pages on the side that opens. */
function drawShut(figure: Figure, [x, y]: Point, moment: Moment, open: number): void {
	let isUp = moment.view === "up";
	let way = isUp ? -1 : 1;
	let [near, far] = [x - way * 8, x + way * 7.4];
	let away = open * 7;
	figure.draw(
		flat(
			[
				[near, y - 7.4],
				[far + way * 1.4, y - 7.4],
				[far + way * 1.4, y + 9.6],
				[near, y + 9.6],
			],
			"c",
		),
	);
	figure.mark(
		flat(
			[
				[near, y + 5],
				[far + way * 0.8, y - 7],
				[far + way * 0.8, y + 8.4],
				[near, y + 8.4],
			],
			"p",
		),
	);
	for (let down of [-4, 0, 4])
		figure.mark(
			limb(
				[
					[far - way, y + down],
					[far + way * 0.6, y + down],
				],
				0.4,
				0.4,
				"P",
			),
		);
	let cover: Point[] = [
		[near, y - 9],
		[far - way * away * 0.5, y - 9 - away],
		[far - way * away * 0.5, y + 7.4 - away],
		[near, y + 7.4],
	];
	figure.draw(flat(cover, "b"));
	figure.mark(
		limb(
			[
				[near + way * 1.6, y - 8],
				[near + way * 1.6, y + 6.6],
			],
			1.5,
			1.5,
			isUp ? "bc" : "ac",
		),
	);
	drawCorners(figure, cover.slice(1, 3), [x, y - away * 0.6]);
	let middle: Point = [x + way * (1.6 - away * 0.25), y - 2.4 - away * 0.5];
	if (isUp) {
		figure.mark(ball(...middle, 3.4, 3.6, "yY"), ball(...middle, 2, 2.2, "e"));
		return;
	}
	drawEye(figure, middle, moment, 3.4 - open);
	drawClasp(figure, middle[0], middle[1] + 5, open > 0.2);
}

/** One of its pages, bent as it turns, with its sign or its lines. */
function drawPage(
	figure: Figure,
	[x, y]: Point,
	side: number,
	open: number,
	{ phase, view }: Moment,
): void {
	let page = PAGES[phase] ?? PAGES[0];
	let far = x + side * (6 + open * 5);
	let up = open * 3;
	let cover: Point[] = [
		[x, y - 8],
		[far + side * 1.6, y - 9.4 - up],
		[far + side * 1.6, y + 7 - up],
		[x, y + 9.4],
	];
	figure.draw(flat(cover, side < 0 ? "a" : "b"));
	if (view === "up") return;
	figure.mark(
		flat(
			[
				[x, y - 7],
				[x + side * 5, y - 9 - up * 0.6],
				[far, y - 8 - up],
				[far, y + 5 - up],
				[x + side * 5, y + 5 - up * 0.6],
				[x, y + 7.6],
			],
			side < 0 ? page.light : page.dark,
		),
	);
	let left = Math.round((x + far) / 2 - 2.5);
	if (side < 0) {
		figure.mark(
			pixels(
				page.sign.map((row) => row.replaceAll("#", page.dark)),
				left,
				Math.round(y - 4 - up),
			),
		);
		return;
	}
	for (let down of [-4, -1, 2])
		figure.mark(
			limb(
				[
					[x + 2.4, y + down - 0.4],
					[far - 2, y + down - up * 0.8],
				],
				0.5,
				0.5,
				"w",
			),
		);
}

/** It open at a page: both of them glow at whoever is before it, and its covers are what is seen from behind. */
function drawOpen(figure: Figure, [x, y]: Point, moment: Moment, open: number): void {
	let isUp = moment.view === "up";
	let page = PAGES[moment.phase] ?? PAGES[0];
	if (isUp) figure.mark(ball(x, y - 6, 12.4, 8, page.light));
	for (let side of [-1, 1]) drawPage(figure, [x, y], side, open, moment);
	if (!isUp) {
		figure.mark(
			limb(
				[
					[x, y - 7],
					[x, y + 8],
				],
				0.6,
				0.6,
				"w",
			),
		);
		figure.draw(
			limb(
				[
					[x, y + 8],
					[x + 1, y + 13],
				],
				1.3,
				1,
				"e",
			),
		);
		return;
	}
	figure.draw(
		limb(
			[
				[x, y - 7],
				[x, y + 8.4],
			],
			2,
			2,
			"bc",
		),
	);
	for (let down of [-4, 1, 6])
		figure.mark(
			limb(
				[
					[x - 1.6, y + down],
					[x + 1.6, y + down],
				],
				0.6,
				0.6,
				"y",
			),
		);
	drawEye(figure, [x + 7, y - 3 - open * 2], moment, 2.8);
}

/** It from its side: two covers joined at its spine, that open as a beak over the light of its page. */
function drawSide(figure: Figure, [x, y]: Point, moment: Moment, open: number): void {
	let page = PAGES[moment.phase] ?? PAGES[0];
	let gape = open * 7;
	let spine = x - 7;
	let far = x + 7 - open * 1.4;
	figure.draw(
		flat(
			[
				[spine, y - 9],
				[far + gape * 0.3, y - 7 - gape * 1.6],
				[far + gape * 0.3, y + 6 - gape],
				[spine, y + 7],
			],
			"c",
		),
	);
	if (open > 0.5) {
		figure.mark(
			flat(
				[
					[spine, y - 7.6],
					[far + 1, y - 5.6 - gape * 1.6],
					[far + 1, y + 4 - gape],
					[spine, y + 6],
				],
				page.light,
			),
		);
		figure.draw(
			flat(
				[
					[spine, y - 7],
					[far + 2, y - 4 - gape * 0.4],
					[far + 2, y + 8 - gape * 0.2],
					[spine, y + 8],
				],
				page.dark,
			),
		);
		figure.mark(
			limb(
				[
					[spine + 2, y - 5],
					[far, y - 3 - gape * 0.3],
				],
				0.5,
				0.5,
				"w",
			),
		);
	} else
		figure.draw(
			flat(
				[
					[spine, y - 7.4],
					[far + 1, y - 7 - gape * 0.4],
					[far + 1, y + 7 - gape * 0.4],
					[spine, y + 8],
				],
				"p",
			),
		);
	let cover: Point[] = [
		[spine, y - 8],
		[far - 1, y - 5.4 + gape * 0.5],
		[far - 1, y + 9.4 + gape * 0.4],
		[spine, y + 8.6],
	];
	figure.draw(flat(cover, "b"));
	figure.mark(
		limb(
			[
				[spine + 1.4, y - 7],
				[spine + 1.4, y + 7.6],
			],
			1.4,
			1.4,
			"ac",
		),
	);
	drawCorners(figure, cover.slice(1, 3), [x, y + 2 + gape * 0.4]);
	drawEye(figure, [x + 1, y + gape * 0.3], moment, 2.8);
	figure.mark(pixels(["ywywywy", "YoYoYoY"], Math.round(x - 3), Math.round(y + 5 + gape * 0.3)));
}

/** It on the floor, fallen open on its face, with the light of its pages gone and a leaf that came loose. */
function drawFallen(figure: Figure, { view }: Moment): void {
	let way = view === "side" ? -1 : 1;
	let y = FEET + LIFT;
	let x = MIDDLE;
	figure.draw(
		flat(
			[
				[x + way * 7, y - 3],
				[x + way * 16, y - 4.6],
				[x + way * 17, y + 0.4],
				[x + way * 9, y + 1],
			],
			"p",
		),
	);
	figure.draw(
		flat(
			[
				[x - 12, y - 1],
				[x + 12, y - 1],
				[x + 11, y + 1],
				[x - 11, y + 1],
			],
			"p",
		),
	);
	figure.head([x, y - 2], () => {
		figure.draw(
			flat(
				[
					[x - 13, y - 1],
					[x - 9, y - 9],
					[x, y - 11],
					[x, y - 3],
				],
				"a",
			),
			flat(
				[
					[x + 13, y - 1],
					[x + 9, y - 9],
					[x, y - 11],
					[x, y - 3],
				],
				"b",
			),
		);
		figure.draw(
			limb(
				[
					[x, y - 10.4],
					[x, y - 3.4],
				],
				1.5,
				1.5,
				"bc",
			),
		);
		if (view === "up") figure.mark(ball(x - 6, y - 5.4, 2.4, 2, "yY"));
		else
			figure.mark(
				ball(x + 6 * way, y - 5.4, 3.6, 2.4, "yY"),
				limb(
					[
						[x + 6 * way - 2.4, y - 5.2],
						[x + 6 * way + 2.4, y - 5.2],
					],
					0.6,
					0.6,
					"o",
				),
			);
	});
}

/** Draws it in a moment. */
function drawBook(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, step, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	if (pose === "fall" && frame === 1) {
		drawFallen(figure, moment);
		return figure;
	}
	let open = openOf(moment);
	let bob = choose((frame % 2) * 1.4, [isTired, 5 + frame], [isHurt, -1]);
	let ahead = view === "side" ? thrust * 2.4 : step * 0.8;
	let at: Point = [
		MIDDLE + ahead - (isHurt ? 1.6 : 0),
		FEET - 11 + bob + (view === "down" ? thrust * 1.6 : 0),
	];
	let draw = choose(open > 0.6 ? drawOpen : drawShut, [view === "side", drawSide]);
	figure.head([MIDDLE, FEET - 10], () => draw(figure, at, moment, open));
	return figure;
}

/** The Spellbook. */
export const SPELL_BOOK: StyleCreature = {
	phases: 3,
	head: 33,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FEET],
		shadow: 0.8,
		lift: LIFT,
		rest: null,
		draw: drawBook,
		palettes: coatsOf({
			a: "#a868c8",
			b: "#6c3c94",
			c: "#40245c",
			d: "#f07888",
			e: "#c03858",
			f: "#701c40",
			p: "#f8ecc8",
			P: "#bca078",
			y: "#ffdc70",
			Y: "#b47c34",
			r: "#a82848",
			h: "#ffc050",
			H: "#e8602c",
			i: "#d0f8ff",
			I: "#58b0e8",
			v: "#d0ffb0",
			V: "#48b468",
			x: "#38a8c0",
		}),
	},
};
