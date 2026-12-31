/**
 * The fox: thin legs, a white chin and a tail as large as its body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, curve, flat, limb, shaped } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, feetAt, FRAME, leg, legPair, mark, piece, SWING } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	".o............o.",
	"oao..........oao",
	"oaao........oaao",
	"oaaao......oaaao",
	"oaiaaooooooaaiao",
	"oaiiaaaaaabbiiao",
	"oaiaaaaaaabbbiao",
	"oaaaaaaaabbbbbao",
	"oaavxaaaabbxvbbo",
	"oaaxxaaaabbxxbbo",
	"oawwwaaabbbwwwbo",
	".owwwwabbbwwwwo.",
	"..owwwwxxwwwWo..",
	"...owwwxxwwWo...",
	"....oowwwWoo....",
	"......oooo......",
];

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { isMoving, reach } = moment;
	let feet = feetAt(moment, 18, 31, 7.5);
	leg(figure, [19, y + 1], feet.farHind, [2.2, 1.1], "dD", "k");
	leg(figure, [31, y + 2], feet.farFore, [1.9, 1.1], "dD", "k");
	let lift = isMoving ? -2 - reach * 2 : 3;
	let tail = curve([
		[15, y - 1],
		[9, y - 3 + lift * 0.4],
		[4, y - (isMoving ? 2 : 9)],
	]);
	let tip = tail.at(-1)!;
	figure.draw(
		shaped(
			tail,
			tail.map((_, index) => 1.8 + Math.sin((index / (tail.length - 1)) * 2.6) * 2.4),
			"abc",
		),
		ball(tip[0], tip[1], 2.3, 2.3, "wW"),
		ball(18.4, y, 5.8, 4.7, "abc"),
		ball(24.5, y - 0.4, 6.4, 4, "abc"),
		ball(30.5, y - 0.2, 5.6, 5, "abc"),
	);
	figure.mark(ball(32.5, y + 2.4, 3, 2.4, "wW"));
	leg(figure, [17.4, y + 1.6], feet.hind, [2.9, 1.2], "bcd", "k");
	leg(figure, [30, y + 2.4], feet.fore, [2.1, 1.2], "bcd", "k");
	let [x, top] = [36.5 + reach, y - (isMoving ? 3 : 4.4)];
	figure.draw(
		piece(
			[x, top],
			[
				[-3.6, -2],
				[-3.4, -8.6],
				[0.6, -3],
			],
			"c",
		),
		ball(x, top, 4.8, 4.2, "abc"),
		limb(
			[
				[x + 2, top + 1],
				[x + 8, top + 1.8],
			],
			2.6,
			0.9,
			"ab",
		),
		piece(
			[x, top],
			[
				[-2, -2.4],
				[-0.4, -9],
				[2.6, -2.4],
			],
			"a",
		),
	);
	figure.mark(
		mark(["D", "D"], x - 1, top - 7),
		mark(["wwwwww", "wwwww."], x + 1, top + 2),
		mark(["xx", "xx"], x + 7, top + 0.4),
		mark(["vx", "xx"], x + 1, top - 1.4),
	);
	if (moment.isWild !== true) cloth(figure, [23.6, y - 4], 6.2, 5);
}

/** A shape on each side of the face, by its corners on the right one. */
function twice(head: number, corners: ReadonlyArray<Point>, key: string) {
	return [-1, 1].map((side) =>
		piece(
			[FRAME.x, head],
			corners.map(([across, down]): Point => [side * across, down]),
			key,
		),
	);
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	behind.draw(
		shaped(
			[
				[FRAME.x + 4, y - 1],
				[FRAME.x + 11 + swing, y - 4],
				[FRAME.x + 13 + swing * 2, y - 10],
			],
			[2, 3.4, 2.4],
			"abc",
		),
		ball(FRAME.x + 13 + swing * 2, y - 11, 2.1, 2.1, "wW"),
		ball(FRAME.x, y - 0.6, 7, 6, "abc"),
	);
	legPair(front, moment, { spread: 4.4, top: y + 2, thick: 1.5, tones: "cd", hoof: "k" });
	let head = y + 1.4;
	front.draw(ball(FRAME.x, y + 1.6, 6, 5.2, "abc"));
	front.mark(ball(FRAME.x, y + 5, 3, 2.4, "wW"));
	front.draw(
		...twice(
			head,
			[
				[1.4, -3],
				[6.6, -9],
				[6.6, -0.6],
			],
			"a",
		),
	);
	front.mark(
		...twice(
			head,
			[
				[3.4, -3],
				[5.8, -6.6],
				[5.8, -1],
			],
			"i",
		),
	);
	front.draw(
		ball(FRAME.x, head, 6.8, 4.4, "abb"),
		piece(
			[FRAME.x, head],
			[
				[-4, 1],
				[4, 1],
				[1, 6],
				[-1, 6],
			],
			"b",
		),
	);
	front.mark(
		...twice(
			head,
			[
				[6.4, 0.6],
				[2, 1.4],
				[1, 5.4],
				[4, 3.4],
			],
			"w",
		),
		mark(["xx", "xx"], FRAME.x - 1, head + 4),
		mark(["vx....xv", "xx....xx"], FRAME.x - 4, head - 1.6),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	for (let side of [-1, 1]) {
		behind.draw(
			flat(
				[
					[FRAME.x + side * 1.4, y - 7],
					[FRAME.x + side * 6.6, y - 13.4],
					[FRAME.x + side * 6.6, y - 5],
				],
				"c",
			),
		);
	}
	behind.draw(ball(FRAME.x, y - 5, 6, 4.6, "abc"));
	legPair(behind, moment, { spread: 4.2, top: y + 2, thick: 2.1, tones: "cd", hoof: "k" });
	behind.draw(
		ball(FRAME.x, y + 0.6, 6.8, 5.8, "abc"),
		shaped(
			[
				[FRAME.x, y],
				[FRAME.x + 2 + swing * 1.2, y + 3],
				[FRAME.x + 5 + swing * 2, y + 6],
			],
			[1.8, 3.6, 2.6],
			"abc",
		),
		ball(FRAME.x + 6 + swing * 2, y + 7, 2.3, 2.1, "wW"),
	);
}

/** The fox, which goes by almost unheard. */
export const FOX: MountLook = {
	back: 10,
	face: FACE,
	palette: {
		o: "#2a1418",
		a: "#ffb060",
		b: "#e87830",
		c: "#a84420",
		w: "#fff8ec",
		W: "#e0c8b8",
		d: "#50303c",
		D: "#342028",
		x: "#241018",
		k: "#342028",
		i: "#f8b098",
		v: "#ffffff",
	},
	draw(view, moment, behind, front) {
		let y = 22.4 - moment.rise * 1.1;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
