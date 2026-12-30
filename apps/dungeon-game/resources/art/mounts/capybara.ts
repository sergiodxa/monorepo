/**
 * The capybara: a barrel with a square nose, short legs, no tail and no hurry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, flat, pixels } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, feetAt, FRAME, leg, legPair } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	"..oo........oo..",
	".oeo........oeo.",
	".ocooooooooooco.",
	"..oaaaaaabbbbo..",
	"..oaaaabbbbbbo..",
	"..oaaabbbbbbbo..",
	".oxxabbbbbbbxxo.",
	".oxwbbbbbbbbwxo.",
	".oabbbbbbbbbbbo.",
	".oabbbbbbbbbbbo.",
	".obbbnnnnnnbbbo.",
	".obbnonnnnonbbo.",
	".obbbnnnnnnbbbo.",
	".ocbbbbnnbbbbco.",
	"..occcccccccco..",
	"...oooooooooo...",
];

/** A shape by its corners, moved to a place. */
function piece([x, y]: Point, corners: ReadonlyArray<Point>, key: string) {
	return flat(
		corners.map(([across, down]): Point => [x + across, y + down]),
		key,
	);
}

/** A small mark by its upper left corner, on whole pixels. */
function mark(grid: Grid, x: number, y: number) {
	return pixels(grid, Math.round(x), Math.round(y));
}

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let feet = feetAt(moment, 17, 31, 4.5);
	leg(figure, [18, y + 3], feet.farHind, [2.3, 1.6], "cc", "k");
	leg(figure, [31, y + 3], feet.farFore, [2.3, 1.6], "cc", "k");
	figure.draw(
		ball(18, y, 7.4, 6, "abc"),
		ball(25, y - 0.2, 7.4, 6.1, "abc"),
		ball(30, y, 6.4, 5.8, "abc"),
	);
	leg(figure, [16.5, y + 3], feet.hind, [3, 1.7], "abc", "k");
	leg(figure, [30, y + 3], feet.fore, [2.5, 1.7], "abc", "k");
	let head: Point = [36 + moment.reach * 0.7, y - 3.4];
	let [x, top] = head;
	figure.draw(ball(x - 3, top - 4.6, 1.7, 1.8, "ce"));
	figure.draw(
		piece(
			head,
			[
				[-5, -2.6],
				[-2, -4.8],
				[5.6, -3.6],
				[7.4, -1.6],
				[7.4, 3],
				[5.6, 4.4],
				[-3, 5.4],
			],
			"b",
		),
		piece(
			head,
			[
				[-4, -3],
				[-2, -4.8],
				[5.6, -3.6],
				[6.6, -2.4],
				[-4, -1.6],
			],
			"a",
		),
		piece(
			head,
			[
				[-3, 5.4],
				[5.6, 4.4],
				[7.2, 2.6],
				[-2, 3],
			],
			"c",
		),
	);
	figure.draw(ball(x - 3.4, top - 4, 1.4, 1.6, "ec"));
	figure.mark(
		mark(["nn", "nn", "n."], x + 5.4, top - 2.6),
		mark(["xx", "wx"], x, top - 2.6),
		mark(["dddd"], x + 3, top + 1.8),
	);
	if (moment.isWild !== true) cloth(figure, [23.6, y - 5.2], 6.6, 5.8);
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	behind.draw(ball(FRAME.x, y - 1, 8.4, 6.8, "abc"));
	legPair(front, moment, { spread: 4.8, top: y + 3, thick: 2.1, tones: "bc", hoof: "k" });
	front.draw(ball(FRAME.x, y + 1, 7.6, 5.8, "abc"));
	let head: Point = [FRAME.x, y + 0.8];
	for (let side of [-1, 1]) front.draw(ball(FRAME.x + side * 4.8, head[1] - 5, 1.9, 1.8, "ec"));
	front.draw(
		piece(
			head,
			[
				[-5, -5],
				[5, -5],
				[5.6, 1],
				[4.6, 5],
				[-4.6, 5],
				[-5.6, 1],
			],
			"b",
		),
		piece(
			head,
			[
				[-5, -5],
				[3, -5],
				[1, -2.6],
				[-5.4, -1],
			],
			"a",
		),
		piece(
			head,
			[
				[-4.6, 3.4],
				[5, 3.4],
				[4.6, 5],
				[-4.6, 5],
			],
			"c",
		),
	);
	front.mark(
		mark(["n..n", "nnnn"], FRAME.x - 2, head[1] + 1),
		mark(["xx......xx", "wx......xw"], FRAME.x - 5, head[1] - 2),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	for (let side of [-1, 1]) behind.draw(ball(FRAME.x + side * 5.6, y - 8.6, 1.9, 1.9, "ec"));
	behind.draw(ball(FRAME.x, y - 5, 6.6, 5, "abc"));
	legPair(behind, moment, { spread: 5, top: y + 3, thick: 2.5, tones: "bc", hoof: "k" });
	behind.draw(ball(FRAME.x, y + 0.4, 8.2, 7, "abc"));
	behind.mark(ball(FRAME.x, y + 4, 2.4, 1.6, "c"));
}

/** The capybara, which goes with everything. */
export const CAPYBARA: MountLook = {
	back: 10,
	face: FACE,
	palette: {
		o: "#2a1a18",
		a: "#e0a868",
		b: "#b87840",
		c: "#7c4c2c",
		d: "#5c3824",
		e: "#94602f",
		w: "#ffffff",
		x: "#1c1214",
		k: "#4c3028",
		n: "#5c3c30",
	},
	draw(view, moment, behind, front) {
		let y = 23 - moment.rise * 0.8;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
