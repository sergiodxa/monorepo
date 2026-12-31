/**
 * The boar: shoulders over a low head, a short crest and two pale tusks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, curve, flat, limb } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, feetAt, FRAME, leg, legPair, mark, piece, SWING } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	".oo....ee....oo.",
	"oaao..oeeo..obbo",
	"oaaaoooeeooobbbo",
	".oaaaaaaaaaabbo.",
	"..oaaaaaaaabbo..",
	".oaaaaaaaaaabbo.",
	".oaxxaaaaabxxbo.",
	".oaxvaaaaabvxbo.",
	".oaaaaaaaabbbbo.",
	".oaaaonnnNobbbo.",
	".owaonnnnNNobwo.",
	".owaonxnnxNobwo.",
	".owwonxnnxNowwo.",
	"..oWaonnnNobWo..",
	"...oobonnobboo..",
	".....oooooo.....",
];

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { isMoving, reach } = moment;
	let feet = feetAt(moment, 17, 32, 5.5);
	leg(figure, [18, y + 2], feet.farHind, [2.4, 1.5], "cc", "k");
	leg(figure, [32, y + 2], feet.farFore, [2.4, 1.5], "cc", "k");
	figure.draw(
		limb(
			curve([
				[12, y - 1],
				[9, y - 2 + reach],
				[8, y + 2 - reach * 2],
			]),
			0.9,
			0.7,
			"c",
		),
	);
	for (let index = 0; index < 6; index++) {
		let high = 6.6 + Math.min(index, 3) * 0.5;
		figure.draw(
			piece(
				[16 + index * 3.4, y],
				[
					[0, -3],
					[-0.5, -high],
					[4, -3],
				],
				"e",
			),
		);
	}
	figure.draw(
		ball(18, y, 6.8, 5.2, "abc"),
		ball(25, y - 0.4, 7, 5.4, "abc"),
		ball(31, y - 0.6, 6.8, 6.4, "abc"),
	);
	leg(figure, [16.5, y + 2], feet.hind, [3, 1.6], "abc", "k");
	leg(figure, [31, y + 2.4], feet.fore, [2.8, 1.6], "abc", "k");
	let [x, top] = [37.5 + reach * 0.8, y + (isMoving ? 1.8 : 1.4)];
	figure.draw(
		piece(
			[x, top],
			[
				[-3, -3],
				[-4.5, -8.5],
				[1, -4],
			],
			"b",
		),
		ball(x, top, 5, 4.8, "abc"),
		limb(
			[
				[x + 2, top + 1],
				[x + 7, top + 2.6],
			],
			3.2,
			2.3,
			"abc",
		),
		ball(x + 8.6, top + 2.8, 1.3, 2.3, "nN"),
	);
	figure.mark(mark([".w", "ww", "w."], x + 4, top + 2), mark(["xx", "vx"], x + 1, top - 2));
	if (moment.isWild !== true) cloth(figure, [23.6, y - 4.6], 6.6, 5.6);
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	behind.draw(ball(FRAME.x, y - 1, 8.4, 6.6, "abc"));
	legPair(front, moment, { spread: 4.8, top: y + 3, thick: 2, tones: "bc", hoof: "k" });
	let head = y + 1.6;
	front.draw(
		ball(FRAME.x, y + 0.4, 7.6, 5.8, "abc"),
		piece(
			[FRAME.x, head],
			[
				[-2, -4],
				[0, -8],
				[2, -4],
			],
			"e",
		),
	);
	for (let side of [-1, 1]) {
		let ear = flat(
			[
				[FRAME.x + side * 2.5, head - 3.5],
				[FRAME.x + side * 7.6, head - 7.6],
				[FRAME.x + side * 6.6, head - 1.5],
			],
			side < 0 ? "a" : "b",
		);
		front.draw(ear);
	}
	front.draw(ball(FRAME.x, head, 6.4, 5, "aab"), ball(FRAME.x, head + 3, 3.4, 2.5, "nN"));
	front.mark(
		mark(["x..x"], FRAME.x - 2, head + 3),
		mark(["w........w", "w........w", "W........W"], FRAME.x - 5, head + 1),
		mark(["xx....xx", "xv....vx"], FRAME.x - 4, head - 2),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	for (let side of [-1, 1]) {
		behind.draw(
			flat(
				[
					[FRAME.x + side * 3, y - 6],
					[FRAME.x + side * 7.6, y - 10.6],
					[FRAME.x + side * 7.4, y - 5],
				],
				"b",
			),
		);
	}
	behind.draw(ball(FRAME.x, y - 5, 7, 5, "abc"));
	legPair(behind, moment, { spread: 5, top: y + 3, thick: 2.4, tones: "bc", hoof: "k" });
	behind.draw(
		ball(FRAME.x, y + 0.6, 8, 6.6, "abc"),
		limb(
			[
				[FRAME.x, y + 0.5],
				[FRAME.x + 1 + swing, y + 3],
				[FRAME.x + 0.4 + swing * 2, y + 6],
			],
			0.9,
			0.9,
			"e",
		),
	);
}

/** The boar, whose dodge pushes whoever is in its way. */
export const BOAR: MountLook = {
	back: 10,
	face: FACE,
	palette: {
		o: "#24161c",
		a: "#d08a58",
		b: "#a05a38",
		c: "#683428",
		e: "#7a3c2c",
		w: "#fff4dc",
		W: "#d8c090",
		n: "#e8a088",
		N: "#b06858",
		x: "#241014",
		k: "#382028",
		v: "#fff8ec",
	},
	draw(view, moment, behind, front) {
		let y = 23 - moment.rise;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
