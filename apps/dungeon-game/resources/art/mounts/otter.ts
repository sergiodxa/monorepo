/**
 * The otter: long and low, with a pale throat and a tail as thick as an arm. Its back bends as it slides.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, curve, limb, shaped } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, feetAt, FRAME, leg, legPair, mark, SWING } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	"................",
	"................",
	"..ooooooooooo...",
	".obooaaaaabooco.",
	".oboaaaaaabbbco.",
	"..oaaaaaabbbbo..",
	".oaaaaaaabbbbbo.",
	".oavxaaaabbxvbo.",
	".oaxxaaaabbxxbo.",
	".oaaawnnnnwbbbo.",
	".oawwwnnnnwwWbo.",
	"nnowwwwnnwwwWonn",
	"..owwwwwwwwWWo..",
	"nn.owwwwwwwWo.nn",
	"....oowwwWoo....",
	"......oooo......",
];

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { isMoving, reach } = moment;
	let feet = feetAt(moment, 17, 32, 5.4);
	let arch = isMoving ? -reach * 0.64 : 0;
	leg(figure, [18, y + 2], feet.farHind, [1.9, 1.4], "cc", "k");
	leg(figure, [32, y + 2], feet.farFore, [1.8, 1.4], "cc", "k");
	let tail = curve([
		[15, y + 0.4],
		[9, y + 2 - reach],
		[4.6, y + 1.6 - reach * 2],
		[0.6, y - 1.6 - reach * 2],
	]);
	figure.draw(
		shaped(
			tail,
			tail.map((_, index) => 3.7 - (index / tail.length) * 2.7),
			"abc",
		),
		ball(17.5, y, 6, 4.6, "abc"),
		ball(25, y - 0.4 - arch, 7.4, 4.6, "abc"),
		ball(32, y - 0.6, 5.4, 4.5, "abc"),
	);
	let belly: Point[] = [
		[20, y + 3.2],
		[35, y + 2.6],
	];
	figure.mark(limb(belly, 1, 1.4, "W"));
	leg(figure, [16.6, y + 2], feet.hind, [2.7, 1.5], "abc", "k");
	leg(figure, [31, y + 2.4], feet.fore, [2.1, 1.5], "abc", "k");
	let [x, top] = [38 + reach * 0.8, y - 3.6];
	let neck: Point[] = [
		[33, y - 0.6],
		[x - 1, top + 1],
	];
	let throat: Point[] = [
		[x - 1.4, top + 3.4],
		[35.6, y + 1.8],
	];
	figure.draw(
		limb(neck, 3.9, 3.6, "abc"),
		ball(x - 2.6, top - 2.8, 1.3, 1.3, "c"),
		ball(x, top, 4.7, 3.9, "abc"),
		ball(x + 3.6, top + 1.3, 3, 2.2, "wW"),
	);
	figure.mark(
		limb(throat, 1.5, 1.9, "w"),
		mark(["nn", "nn"], x + 5, top - 0.6),
		mark(["xx", "vx"], x + 0.6, top - 1.6),
	);
	figure.draw(ball(x - 2.8, top - 2.2, 1.2, 1.3, "bc"));
	if (moment.isWild !== true) cloth(figure, [23.6, y - 4.4], 6.2, 5);
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	behind.draw(
		shaped(
			[
				[FRAME.x + 4, y + 1],
				[FRAME.x + 9, y + 1.4],
				[FRAME.x + 13 + swing, y - 2],
			],
			[2.6, 2, 0.9],
			"abc",
		),
		ball(FRAME.x, y - 0.8, 7, 5.6, "abc"),
	);
	legPair(front, moment, { spread: 4.4, top: y + 3, thick: 1.8, tones: "bc", hoof: "k" });
	let head = y + 0.6;
	front.draw(ball(FRAME.x, y + 1.6, 5.6, 4.8, "abc"));
	front.mark(ball(FRAME.x, y + 4.6, 3.2, 2.6, "wW"));
	for (let side of [-1, 1]) front.draw(ball(FRAME.x + side * 5, head - 2.8, 1.5, 1.5, "bc"));
	front.draw(ball(FRAME.x, head, 6.4, 4.8, "abc"));
	front.mark(
		ball(FRAME.x, head + 2.6, 3.8, 1.9, "wW"),
		mark(["nn", "nn"], FRAME.x - 1, head + 1),
		mark(["vx....xv", "xx....xx"], FRAME.x - 4, head - 1.4),
		mark(["n....n"], FRAME.x - 3, head + 3),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	for (let side of [-1, 1]) behind.draw(ball(FRAME.x + side * 4.4, y - 8, 1.4, 1.4, "bc"));
	behind.draw(ball(FRAME.x, y - 5, 5.6, 4.2, "abc"));
	legPair(behind, moment, { spread: 4.6, top: y + 3, thick: 2, tones: "bc", hoof: "k" });
	behind.draw(
		ball(FRAME.x, y + 0.4, 6.9, 5.8, "abc"),
		shaped(
			[
				[FRAME.x, y + 1],
				[FRAME.x + 1 + swing * 1.4, y + 4.6],
				[FRAME.x + 2 + swing * 3, y + 8],
			],
			[3, 2.4, 1],
			"abc",
		),
	);
}

/** The otter, which slides further than anybody. */
export const OTTER: MountLook = {
	back: 9,
	face: FACE,
	palette: {
		o: "#1c1620",
		a: "#b09080",
		b: "#80605a",
		c: "#54404a",
		w: "#fff0dc",
		W: "#d8b8a4",
		x: "#181018",
		n: "#30202c",
		k: "#4a3440",
		v: "#f8f0f0",
	},
	draw(view, moment, behind, front) {
		let y = 24 - moment.rise * 0.7;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
