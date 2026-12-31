/**
 * The llama: a cloud of wool, a neck held low and ears that point ahead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, limb, shaped } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, feetAt, FRAME, leg, legPair, mark, piece, SWING } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	"..oo........oo..",
	".oFFo......oFFo.",
	".oFiFo....oFiFo.",
	".oFiFooooooFiFo.",
	"..oFoaaaaaaoFo..",
	"...oaaaaaaaaao..",
	"..oaaaaaaaaaabo.",
	"..oaaaffffaabbo.",
	"..obvxffffxvbbo.",
	"..oafxffffxfabo.",
	"..oaffffffffabo.",
	"...offiiiiffbo..",
	"...ofinnnniffo..",
	"...offinniffo...",
	"....offFFffo....",
	".....oooooo.....",
];

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { isMoving, reach } = moment;
	let feet = feetAt(moment, 17.5, 31, 6);
	leg(figure, [18.5, y + 3], feet.farHind, [1.8, 1.2], "LL", "k");
	leg(figure, [31, y + 3], feet.farFore, [1.7, 1.2], "LL", "k");
	figure.draw(
		ball(11.6, y - 2.6 - reach, 2.8, 2.6, "abc"),
		ball(18, y - 0.4, 6.8, 5.4, "abc"),
		ball(25, y - 0.4, 7.2, 5.4, "abc"),
		ball(30.6, y - 0.4, 6.2, 5.4, "abc"),
	);
	for (let index = 0; index < 4; index++)
		figure.draw(ball(15 + index * 5, y + 3.2 + (index % 2) * 0.6, 3.2, 2.4, "bbc"));
	leg(figure, [17, y + 3.6], feet.hind, [2.4, 1.3], "bcl", "k");
	leg(figure, [30, y + 3.8], feet.fore, [2.1, 1.3], "bcl", "k");
	let dip = isMoving ? 2.6 : 0;
	let [x, top] = [38 + dip * 0.7 + reach * 0.5, y - 8.6 + dip];
	figure.draw(
		shaped(
			[
				[33, y - 1],
				[36 + dip * 0.4, y - 4.6 + dip * 0.5],
				[x - 0.8, top + 0.6],
			],
			[4.4, 3.3, 3],
			"abc",
		),
		piece(
			[x, top],
			[
				[-1.6, -2],
				[-2.6, -6.4],
				[0.8, -2.4],
			],
			"F",
		),
		ball(x, top, 3.6, 3.2, "abc"),
		limb(
			[
				[x + 1.4, top + 0.8],
				[x + 5.2, top + 1.4],
			],
			2.2,
			1.7,
			"fF",
		),
		piece(
			[x, top],
			[
				[-0.4, -2],
				[0.2, -7],
				[2.6, -2],
			],
			"b",
		),
	);
	figure.mark(
		mark(["n"], x + 6, top + 0.2),
		mark(["nn"], x + 4.6, top + 2),
		mark(["xx", "vx"], x + 1, top - 1.4),
		ball(x - 1.6, top - 1.6, 1.8, 1.3, "a"),
	);
	if (moment.isWild === true) return;
	figure.mark(
		limb(
			[
				[34, y - 5.6 + dip * 0.4],
				[38.6 + dip * 0.4, y - 3.4 + dip * 0.6],
			],
			0.8,
			0.8,
			"t",
		),
	);
	cloth(figure, [23.6, y - 4.8], 6.6, 6);
	figure.mark(...[18, 22, 26, 29].map((column) => mark(["t"], column, y + 1.4)));
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	behind.draw(ball(FRAME.x, y - 0.6, 8.6, 6.8, "abc"));
	legPair(front, moment, { spread: 4, top: y + 4, thick: 1.5, tones: "lL", hoof: "k" });
	let head = y - 1.4;
	front.draw(
		ball(FRAME.x - 4, y + 2.6, 4, 3.6, "ab"),
		ball(FRAME.x + 4, y + 2.6, 4, 3.6, "bc"),
		ball(FRAME.x, y + 2, 5, 5, "abc"),
		limb(
			[
				[FRAME.x, y + 4],
				[FRAME.x, head + 1],
			],
			3.8,
			3,
			"abc",
		),
	);
	front.mark(mark(["tttttt"], FRAME.x - 3, y + 5));
	for (let side of [-1, 1]) {
		let ear = [
			[1, -2],
			[3.4, -7.8],
			[5, -4.6],
			[4.2, -1],
		].map(([across, down]): Point => [side * across!, down!]);
		front.draw(piece([FRAME.x, head], ear, "F"));
		front.mark(mark(["i", "i"], FRAME.x + side * 3.4 - 0.5, head - 6));
	}
	front.draw(ball(FRAME.x, head + 0.8, 4.6, 5.2, "ff"));
	front.mark(
		mark([".aaaaaa.", "aaaaaaaa", ".aa..aa."], FRAME.x - 4, head - 4),
		mark(["vx....xv", "xx....xx"], FRAME.x - 4, head - 0.6),
		mark(["iiii", "inni", "iiii"], FRAME.x - 2, head + 2.4),
		mark(["FF"], FRAME.x - 1, head + 5),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	for (let side of [-1, 1]) {
		let ear = [
			[1.4, -12],
			[4, -17],
			[4.6, -11],
		].map(([across, down]): Point => [side * across!, down!]);
		behind.draw(piece([FRAME.x, y], ear, "c"));
	}
	behind.draw(ball(FRAME.x, y - 10, 4.4, 4, "abc"), ball(FRAME.x, y - 5, 6.6, 5, "abc"));
	legPair(behind, moment, { spread: 4.4, top: y + 4, thick: 1.8, tones: "lL", hoof: "k" });
	behind.draw(
		ball(FRAME.x, y + 0.4, 8.6, 6.8, "abc"),
		ball(FRAME.x - 4, y + 3.4, 4, 3.2, "bbc"),
		ball(FRAME.x + 4, y + 3.4, 4, 3.2, "bcc"),
		ball(FRAME.x + swing, y + 3, 2.8, 3.2, "abc"),
	);
}

/** The llama, which nothing scares. */
export const LLAMA: MountLook = {
	back: 11,
	face: FACE,
	palette: {
		o: "#2a2028",
		a: "#fffaf0",
		b: "#e8dcc8",
		c: "#b8a498",
		f: "#c89878",
		F: "#946850",
		n: "#4a3034",
		x: "#201418",
		v: "#ffffff",
		k: "#4c3c44",
		l: "#d0c0b0",
		L: "#a08c88",
		i: "#f0c8a8",
		t: "#e04848",
	},
	draw(view, moment, behind, front) {
		let y = 21.6 - moment.rise;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
