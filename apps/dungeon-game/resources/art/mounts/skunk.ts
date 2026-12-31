/**
 * The skunk: two white lines that meet in a tail larger than its head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, curve, limb, shaped } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, feetAt, FRAME, leg, legPair, mark, piece, SWING } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	"................",
	".ooo...oo...ooo.",
	"obbbo.owwo.obbbo",
	"obaabowwwwobbbbo",
	".obaaawwwwbbbbo.",
	".oaaaawwwwbbbbo.",
	"oaaaaawwwwbbbbbo",
	"oaaexaawwbbxebbo",
	"oaaxxabwwbbxxbbo",
	"oabbbbbwwbbbbbco",
	".obbbbbnnbbbbco.",
	".obbbbnnnnbbbco.",
	"..obbbbnnbbbco..",
	"...obbbccbbco...",
	"....oobccboo....",
	"......oooo......",
];

/** Its tail, dark at the edges and white along the middle, as thick at each place as its radius there. */
function plume(figure: Figure, places: ReadonlyArray<Point>, thick: ReadonlyArray<number>): void {
	let line = curve(places);
	let widths = line.map((_, index) => {
		let share = (index / (line.length - 1)) * (thick.length - 1);
		let from = thick[Math.floor(share)]!;
		return from + ((thick[Math.floor(share) + 1] ?? from) - from) * (share % 1);
	});
	figure.draw(shaped(line, widths, "abc"));
	figure.mark(
		shaped(
			line,
			widths.map((width) => Math.max(0.6, width - 2)),
			"wW",
		),
	);
}

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { isMoving, reach } = moment;
	let feet = feetAt(moment, 17.5, 31, 4.6);
	leg(figure, [18.5, y + 3], feet.farHind, [2, 1.4], "dd", "k");
	leg(figure, [31, y + 3], feet.farFore, [1.9, 1.4], "dd", "k");
	let wind = isMoving ? 1 : 0;
	plume(
		figure,
		[
			[14, y - 0.5],
			[8.6 - wind * 2, y - 2 + wind],
			[6 - wind * 3, y - 9 + wind * 5 + reach],
			[9.6 - wind * 8, y - 14 + wind * 7 + reach * 1.5],
		],
		[2.4, 4, 4.8, 3.2],
	);
	figure.draw(
		ball(18, y, 6.8, 5.6, "abc"),
		ball(25, y - 0.2, 7, 5, "abc"),
		ball(31, y, 5.4, 4.8, "abc"),
	);
	figure.mark(
		shaped(
			[
				[13, y - 1.6],
				[18, y - 3.4],
				[32, y - 3],
				[36, y - 5],
			],
			[1.4, 1.3, 1.2, 1],
			"wW",
		),
	);
	leg(figure, [16.6, y + 3], feet.hind, [2.9, 1.5], "bbc", "k");
	leg(figure, [30, y + 3], feet.fore, [2.2, 1.5], "bbc", "k");
	let [x, top] = [37 + reach * 0.7, y - 2.4];
	figure.draw(
		ball(x - 3, top - 3, 1.5, 1.5, "bc"),
		ball(x, top, 4.6, 4, "abc"),
		limb(
			[
				[x + 2, top + 1],
				[x + 6.2, top + 2.2],
			],
			2.5,
			1.3,
			"abc",
		),
		ball(x - 2.4, top - 3, 1.4, 1.5, "ab"),
	);
	figure.mark(
		shaped(
			[
				[x - 4, top - 2.4],
				[x, top - 3],
				[x + 4.6, top - 0.2],
			],
			[1.2, 1, 0.6],
			"w",
		),
		mark(["nn", "nn"], x + 6, top + 1),
		mark(["ex", "xx"], x + 1.4, top - 0.8),
	);
	if (moment.isWild !== true) cloth(figure, [23.6, y - 4.6], 6.2, 5.4);
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	plume(
		behind,
		[
			[FRAME.x + 3, y],
			[FRAME.x + 10, y - 2],
			[FRAME.x + 13 + swing, y - 8],
			[FRAME.x + 10.6 + swing * 1.6, y - 14],
		],
		[2.4, 3.6, 4.4, 2.8],
	);
	behind.draw(ball(FRAME.x, y - 0.8, 7.4, 6, "abc"));
	legPair(front, moment, { spread: 4.6, top: y + 3, thick: 1.8, tones: "bc", hoof: "k" });
	let head = y + 1.2;
	front.draw(ball(FRAME.x, y + 1.6, 6, 5, "abc"));
	for (let side of [-1, 1]) front.draw(ball(FRAME.x + side * 5, head - 3.4, 1.8, 1.8, "bc"));
	front.draw(ball(FRAME.x, head, 6.2, 4.8, "abc"), ball(FRAME.x, head + 3, 2.8, 2, "bc"));
	front.mark(
		piece(
			[FRAME.x, head],
			[
				[-2.6, -5],
				[2.6, -5],
				[1, 1.6],
				[-1, 1.6],
			],
			"w",
		),
		mark(["nn", "nn"], FRAME.x - 1, head + 2),
		mark(["ex....xe", "xx....xx"], FRAME.x - 4, head - 1),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	for (let side of [-1, 1]) behind.draw(ball(FRAME.x + side * 4.6, y - 9, 1.6, 1.6, "bc"));
	behind.draw(ball(FRAME.x, y - 5, 5.8, 4.6, "abc"));
	legPair(behind, moment, { spread: 4.8, top: y + 3, thick: 2.2, tones: "bc", hoof: "k" });
	behind.draw(ball(FRAME.x, y + 0.4, 7.4, 6, "abc"));
	plume(
		behind,
		[
			[FRAME.x, y + 4],
			[FRAME.x + 5 + swing * 0.6, y + 3],
			[FRAME.x + 9 + swing, y - 1],
			[FRAME.x + 11 + swing * 1.6, y - 7],
		],
		[2.4, 3.8, 4.4, 2.8],
	);
}

/** The skunk, whose smell nobody bears. */
export const SKUNK: MountLook = {
	back: 10,
	face: FACE,
	palette: {
		o: "#14101e",
		a: "#787094",
		b: "#4c4664",
		c: "#322c48",
		d: "#241f36",
		w: "#ffffff",
		W: "#ccc8dc",
		x: "#0c0814",
		n: "#f0a0a8",
		k: "#241f36",
		e: "#ffe890",
	},
	draw(view, moment, behind, front) {
		let y = 23 - moment.rise;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
