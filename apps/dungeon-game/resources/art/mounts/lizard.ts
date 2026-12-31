/**
 * The lizard: the lowest of all and as long as two people, with a crest of embers and a line of light down its
 * side. Shy, it is only two eyes in a crack of the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, curve, flat, limb, shaped } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, FRAME, mark, piece, SWING } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	".......oo.......",
	"......oeeo......",
	".....oeeeeo.....",
	"...oooeEEeooo...",
	"..oaaaaaaabbbo..",
	".oaaaaaaabbbbbo.",
	".oyyaaaaabbbyyo.",
	".oxyaaaabbbbyxo.",
	".oyyaaaabbbbyyo.",
	".obaaaabbbbbbco.",
	"..obaabbbbbbco..",
	"..obbdbbbbdbco..",
	"...obbbbbbbco...",
	"...oyyyyyyyyo...",
	"....oyyyyyyo....",
	".....oooooo.....",
];

/** Which way its legs go at a moment, from back at -1 to ahead at 1. A walk takes shorter steps. */
function strideOf({ isMoving, reach }: Moment): number {
	if (!isMoving || Math.abs(reach) < 0.4) return 0;
	return -Math.sign(reach) * (Math.abs(reach) < 1 ? 0.6 : 1);
}

/** A leg from the side, bent out from its body, with its toes on the floor. */
function sideLeg(
	figure: Figure,
	[hip, y]: Point,
	stride: number,
	isNear: boolean,
	isMoving: boolean,
): void {
	let foot = hip + stride * 4.4;
	let ground = FRAME.y - 1 - (isMoving && stride <= 0 ? 1 : 0);
	figure.draw(
		shaped(
			[
				[hip, y + 1],
				[hip + stride * 1.4 - 2, y + 2.6],
				[foot, ground],
			],
			isNear ? [2.1, 1.7, 1.2] : [1.8, 1.4, 1.1],
			isNear ? "bbc" : "cd",
		),
		piece(
			[foot, ground],
			[
				[-1.4, -1],
				[1.6, -1],
				[3.4, 1],
				[-1.4, 1],
			],
			isNear ? "k" : "Y",
		),
	);
}

/** The head from the side, with a pale jaw. */
function sideHead(figure: Figure, head: Point): void {
	let [x, y] = head;
	figure.draw(
		piece(
			head,
			[
				[-5, -1.6],
				[-1, -4.4],
				[3, -3.2],
				[8, -0.4],
				[8.2, 1.8],
				[-2, 3.6],
				[-5, 3],
			],
			"b",
		),
		piece(
			head,
			[
				[-4, -2],
				[-1, -4.4],
				[3, -3.2],
				[7, -1],
				[-2, -1],
			],
			"a",
		),
		piece(
			head,
			[
				[-3, 3.4],
				[8, 1.6],
				[7, 2.6],
				[-2, 4],
			],
			"y",
		),
	);
	figure.mark(
		mark(["yy", "xy"], x, y - 3),
		mark(["d"], x + 6.4, y - 0.8),
		mark(["ddddd"], x + 2, y + 1),
	);
}

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { isMoving } = moment;
	let stride = strideOf(moment);
	sideLeg(figure, [19, y], -stride - 0.1, false, isMoving);
	sideLeg(figure, [32, y], stride + 0.2, false, isMoving);
	let tail = curve([
		[15, y],
		[9.5, y + 1.6 + stride * 0.6],
		[5, y + 0.4 - stride],
		[0.5, y - 2.6 + stride * 1.4],
	]);
	figure.draw(
		shaped(
			tail,
			tail.map((_, index) => 3.2 - (index / tail.length) * 2.7),
			"abc",
		),
	);
	for (let index = 0; index < 7; index++) {
		figure.draw(
			piece(
				[12.5 + index * 3.4, y - 2],
				[
					[0, 0],
					[1, -4.2],
					[4.1, 0],
				],
				"e",
			),
		);
	}
	figure.draw(
		ball(17.5, y, 6, 3.9, "abc"),
		ball(25, y - 0.2, 7, 4.2, "abc"),
		ball(31.5, y - 0.3, 5.2, 4, "abc"),
	);
	figure.mark(
		limb(
			[
				[13, y + 1.6],
				[34, y + 1.4],
			],
			0.7,
			0.7,
			"y",
		),
	);
	sideLeg(figure, [18, y], stride, true, isMoving);
	sideLeg(figure, [31, y], -stride, true, isMoving);
	sideHead(figure, [38.5, y - (isMoving ? 2 : 2.6)]);
	if (moment.isWild !== true) cloth(figure, [23.6, y - 3.4], 6.4, 4.6);
}

/** The two legs of a pair from the front or from behind, out to the sides, one of them up as it moves. */
function widePair(figure: Figure, { isMoving, turn }: Moment, y: number, toes: number): void {
	for (let side of [-1, 1]) {
		let ground = FRAME.y - (isMoving && (side === 1) === turn < 2 ? 1.6 : 0);
		let at = (across: number, height: number): Point => [FRAME.x + side * across, height];
		figure.draw(
			shaped([at(4.8, y + 1), at(9.3, y + 0.8), at(9, ground - 1)], [2.1, 1.7, 1.2], "bbc"),
			flat(
				[
					at(7.4, ground - 1.8),
					at(10.6, ground - 1.8),
					at(11.5, ground + toes),
					at(7, ground + toes),
				],
				"k",
			),
		);
	}
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	widePair(behind, moment, y, 0.4);
	behind.draw(
		shaped(
			[
				[FRAME.x + 3, y - 2],
				[FRAME.x + 9, y - 6],
				[FRAME.x + 12 + swing, y - 11],
			],
			[2.4, 1.6, 0.7],
			"abc",
		),
		ball(FRAME.x, y - 1, 7, 5.2, "abc"),
	);
	let head: Point = [FRAME.x, y + 1.6];
	front.draw(
		piece(
			head,
			[
				[-2, -4],
				[0, -7.6],
				[2, -4],
			],
			"e",
		),
		piece(
			head,
			[
				[-5.8, -2],
				[-3, -4.8],
				[3, -4.8],
				[5.8, -2],
				[3.6, 3.6],
				[1.6, 5],
				[-1.6, 5],
				[-3.6, 3.6],
			],
			"b",
		),
		piece(
			head,
			[
				[-5, -2.6],
				[-3, -4.8],
				[2, -4.8],
				[1, 0],
				[-1.6, 2],
				[-3, 0],
			],
			"a",
		),
	);
	front.mark(
		mark(["yy......yy", "xy......yx"], FRAME.x - 5, head[1] - 2.4),
		mark(["d..d"], FRAME.x - 2, head[1] + 2),
		mark(["yyyyyy"], FRAME.x - 3, head[1] + 4),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	widePair(behind, moment, y, 0);
	behind.draw(ball(FRAME.x, y - 5, 5.6, 4.4, "abc"), ball(FRAME.x, y, 7, 5.4, "abc"));
	behind.draw(
		piece(
			[FRAME.x, y],
			[
				[-1.6, -1],
				[0, -5],
				[1.6, -1],
			],
			"e",
		),
		shaped(
			[
				[FRAME.x, y + 1],
				[FRAME.x + swing * 2 + 1, y + 4.4],
				[FRAME.x - 1 - swing * 2, y + 8.4],
			],
			[2.8, 2, 0.8],
			"abc",
		),
	);
}

/** Its eyes and the top of its head, out of the crack. */
function drawHidden(figure: Figure): void {
	let head: Point = [FRAME.x, FRAME.y - 4];
	figure.draw(
		piece(
			head,
			[
				[-5.4, 3],
				[-5, -1],
				[-2.6, -3.4],
				[2.6, -3.4],
				[5, -1],
				[5.4, 3],
			],
			"c",
		),
		piece(
			head,
			[
				[-1.4, -2.6],
				[0, -5.4],
				[1.4, -2.6],
			],
			"E",
		),
	);
	figure.mark(mark(["yy....yy", "yx....xy"], FRAME.x - 4, head[1] - 1));
}

/** The lizard, which never stays tired. */
export const LIZARD: MountLook = {
	back: 8,
	face: FACE,
	palette: {
		o: "#10202c",
		a: "#8cf0b0",
		b: "#38b088",
		c: "#1c6c6c",
		d: "#144850",
		y: "#ffe070",
		Y: "#e0a030",
		x: "#241408",
		k: "#ffe8a0",
		e: "#ff8c50",
		E: "#c04c38",
	},
	draw(view, moment, behind, front) {
		if (moment.isHidden === true) {
			drawHidden(behind);
			return;
		}
		let y = 25 - moment.rise * 0.5;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
