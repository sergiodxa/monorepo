/**
 * The Vampire: a pale noble with slicked hair and a collar taller than his ears. The cape hides him until he opens
 * it, crimson inside, and then he glides behind his claws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The size of his picture and the place of his feet. */
const SIZE = { width: 60, height: 52 } as const;
const FEET: Point = [30, 45];

/** Places around a hand or a foot, by how far they are ahead of it and to its side as it points. */
function around([x, y]: Point, angle: number, places: ReadonlyArray<Point>): Point[] {
	let turn = (angle * Math.PI) / 180;
	let [sin, cos] = [Math.sin(turn), Math.cos(turn)];
	return places.map(([ahead, across]) => [
		x + sin * ahead + cos * across,
		y - cos * ahead + sin * across,
	]);
}

/** The joints of an arm, whose elbow goes out behind it: shoulder, upper arm, elbow, forearm and wrist. */
function jointsOf(from: Point, to: Point, bend: number): Point[] {
	let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
	let long = Math.hypot(dx, dy) || 1;
	let on = (share: number, out: number): Point => [
		from[0] + dx * share - (dy / long) * out,
		from[1] + dy * share + (dx / long) * out,
	];
	return [from, on(0.24, bend * 0.6), on(0.5, bend), on(0.76, bend * 0.6), to];
}

/** The way an elbow bends: behind the body from the side, and away from it otherwise. */
function bendOf(from: Point, to: Point, side: number, isSide: boolean): number {
	if (isSide) return 1;
	return to[1] < from[1] ? side : -side;
}

/** The place of a shoulder: to each side of the chest, or in the middle of it from the side. */
function shoulderOf(moment: Moment, side: number, tall: number, wide: number): Point {
	let { isHurt, sink, thrust, view } = moment;
	let isSide = view === "side";
	let push = isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0;
	return [FEET[0] + push + (isSide ? 0 : side * wide), FEET[1] + sink - tall];
}

/** How wide the cape is: shut at rest, and all the way once he has gathered. */
function openingOf({ isHurt, thrust }: Moment): number {
	if (isHurt) return 0.35;
	if (thrust === 0) return 0;
	return thrust < 0 ? -thrust : 0.4 + thrust * 0.4;
}

/** One half of the cape seen from the front or from behind, with the scallops of its hem. */
function halfOf([x, y]: Point, side: number, open: number, sway: number): Point[] {
	let far = 11.4 + open * 10;
	let low = FEET[1] - 2;
	let high = y - 5 - open * 7;
	return [
		[x, y - 6],
		[x + side * 5, y - 6],
		[x + side * far, high],
		[x + side * far, (high + low) / 2],
		[x + side * (far + 1 + sway), low - 1 - open * 6],
		[x + side * far * 0.74, low - 2 - open * 6],
		[x + side * far * 0.6, low + 0.6 - open * 1.5],
		[x + side * far * 0.36, low - 2.4],
		[x + side * 2, low + 0.6],
		[x, low - 1.6],
	];
}

/** The cape from the front, whose lining shows. */
function drawLining(figure: Figure, [x, y]: Point, halves: ReadonlyArray<Point[]>): void {
	figure.draw(...halves.map((half) => flat(half, "b")));
	for (let [index, half] of halves.entries()) {
		let side = index === 0 ? -1 : 1;
		let inner = half.map(([across, down], corner): Point => [
			across - (corner < 2 ? 0 : side * 1.4),
			down + (corner < 5 ? 1.4 : -0.4),
		]);
		figure.mark(
			flat(inner, side < 0 ? "d" : "e"),
			limb([[x + side * 4, y - 4], half[5]!], 0.6, 0.6, "f"),
		);
	}
}

/** The cape from behind: folds that run from the neck to each point of the hem. */
function drawFolds(figure: Figure, [x, y]: Point, halves: ReadonlyArray<Point[]>): void {
	figure.draw(...halves.map((half, index) => flat(half, index === 0 ? "b" : "c")));
	let [left] = halves as [Point[]];
	figure.mark(flat([[x - 1, y - 5], [x - 5, y - 6], left[2]!, left[4]!, left[5]!], "a"));
	for (let [index, half] of halves.entries())
		for (let corner of [5, 7])
			figure.mark(
				limb(
					[[x + (index === 0 ? -2 : 2), y - 5], half[corner]!],
					0.6,
					0.6,
					index === 0 ? "c" : "b",
				),
			);
}

/** The cape from the side: it hangs from his shoulders, spreads behind him, and streams as he glides. */
function drawSideCape(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, step, thrust } = moment;
	let open = openingOf(moment);
	let low = FEET[1] - 2;
	let glide = Math.max(0, thrust);
	let far = 10 + open * 8 + glide * 8 + step;
	let inside = 0.5 + open * 0.3;
	let lift = glide * 11 + open * 3;
	let wave = frame % 2 === 0 ? 0.8 : 0;
	figure.draw(
		flat(
			[
				[x + 4, y - 6],
				[x - 4, y - 7],
				[x - far * 0.7, y - 6 - open * 5 + glide * 3],
				[x - far, y + 2 - lift * 0.3],
				[x - far - 2, low - 1 - lift],
				[x - far * 0.7, low - 2.6 - lift * 0.7],
				[x - far * 0.5, low + wave - lift * 0.5],
				[x - far * 0.2, low - 2],
				[x + 1, low - lift * 0.2],
				[x + 3, y + 2],
			],
			"b",
		),
	);
	figure.mark(
		flat(
			[
				[x + 3, y - 4],
				[x - 2, y - 4],
				[x - far * inside, y - open * 3],
				[x - far * inside, low - 3.4 - lift * 0.6],
				[x, low - 2 - lift * 0.2],
				[x + 3, y + 2],
			],
			"e",
		),
		limb(
			[
				[x - 4, y - 5],
				[x - far * 0.72, low - 3 - lift * 0.7],
			],
			0.7,
			0.7,
			"c",
		),
		limb(
			[
				[x - 5, y - 6],
				[x - far * 0.94, y + 3 - lift * 0.3],
			],
			0.9,
			0.6,
			"a",
		),
	);
}

/** The cape from the side it is seen from. */
function drawCape(figure: Figure, at: Point, moment: Moment): void {
	let { frame, step, view } = moment;
	if (view === "side") {
		drawSideCape(figure, at, moment);
		return;
	}
	let sway = step + (frame % 2 === 0 ? 0.4 : 0);
	let halves = [-1, 1].map((side) => halfOf(at, side, openingOf(moment), sway * side));
	if (view === "down") drawLining(figure, at, halves);
	else drawFolds(figure, at, halves);
}

/** The collar from the side, behind the head. */
function drawSideCollar(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x + 2, y + 8],
				[x - 5, y + 8],
				[x - 10, y - 4],
				[x - 3, y + 1],
			],
			"b",
		),
	);
	figure.mark(
		flat(
			[
				[x + 1, y + 7],
				[x - 3.6, y + 7],
				[x - 7, y],
				[x - 3, y + 2],
			],
			"d",
		),
	);
}

/** The collar, whose two points stand beside the face. */
function drawCollar(figure: Figure, [x, y]: Point, { view }: Moment): void {
	if (view === "side") {
		drawSideCollar(figure, [x, y]);
		return;
	}
	let isBack = view === "up";
	for (let side of [-1, 1]) {
		figure.draw(
			flat(
				[
					[x, y + 9],
					[x + side * 7, y + 8],
					[x + side * 12.6, y - 6],
					[x + side * 5, y - 1],
					[x, y + 2],
				],
				isBack && side < 0 ? "a" : "b",
			),
		);
		if (isBack) continue;
		figure.mark(
			flat(
				[
					[x, y + 8],
					[x + side * 5, y + 7],
					[x + side * 10.6, y - 3],
					[x + side * 4, y + 1],
				],
				side < 0 ? "d" : "e",
			),
		);
	}
}

/** The hair over his brow, combed back from a point in the middle. */
function drawPeak(figure: Figure, [x, y]: Point, isSide: boolean): void {
	if (isSide)
		figure.mark(
			flat(
				[
					[x - 6, y - 2],
					[x + 6, y - 5],
					[x + 6, y - 2],
					[x + 0.6, y - 0.6],
					[x - 1, y + 4],
					[x - 5, y + 4],
				],
				"H",
			),
			pixels(["s.", "sS", "SS"], Math.round(x - 3), Math.round(y)),
		);
	else
		figure.mark(
			flat(
				[
					[x - 6.4, y],
					[x - 5, y - 5],
					[x + 5, y - 5],
					[x + 6.4, y],
					[x + 3, y - 2.4],
					[x, y + 0.6],
					[x - 3, y - 2.4],
				],
				"H",
			),
		);
	figure.mark(ball(x - 1.6, y - 4.4, 2.6, 0.9, "h"));
}

/** His face: long ears, and two small fangs. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let front = isSide ? 2.6 : 0;
	for (let side of isSide ? [] : [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 5, y - 1],
					[x + side * 9.4, y - 5],
					[x + side * 6, y + 3],
				],
				side < 0 ? "s" : "S",
			),
		);
	figure.draw(
		ball(x, y, 6.4, 6.4, "hH"),
		ball(x + front * 0.6, y + 2, isSide ? 5.4 : 5.8, 4.8, "sS"),
	);
	drawPeak(figure, [x, y], isSide);
	drawEyes(figure, [x + front * 0.7, y + 1], moment, ["oo.", ".xo"], isSide ? -1 : 1);
	let isOpen = moment.thrust !== 0 && !moment.isHurt;
	let mouth = isOpen ? ["oooo", "wffw"] : ["oooo", "w..w"];
	if (moment.isHurt) mouth = [".oo."];
	figure.mark(pixels(mouth, Math.round(x - 2 + front * 1.2), Math.round(y + 4.6)));
}

/** His head with the collar around it; from behind the collar covers the neck. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	if (moment.view !== "up") {
		drawCollar(figure, [x, y], moment);
		drawFace(figure, [x, y], moment);
		return;
	}
	figure.draw(ball(x, y, 6.6, 6.8, "hH"));
	for (let across of [-3, 1])
		figure.mark(
			limb(
				[
					[x + across, y - 5],
					[x + across * 0.8, y + 1],
				],
				0.6,
				0.5,
				"h",
			),
		);
	drawCollar(figure, [x, y], moment);
}

/** His waistcoat, a white scarf and a stone at his neck. */
function drawSuit(figure: Figure, [x, y]: Point, { view }: Moment): void {
	if (view === "up") return;
	let front = view === "side" ? 2 : 0;
	figure.mark(
		flat(
			[
				[x - 2.6 + front, y - 6],
				[x + 2.6 + front, y - 6],
				[x + front, y + 1],
			],
			"w",
		),
		pixels(["x"], Math.round(x - 0.5 + front), Math.round(y - 4)),
		pixels(["g", ".", "g"], Math.round(x - 0.5 + front), Math.round(y + 2)),
	);
}

/** His hand: a pale mitten with its thumb out, and long nails that spread once the hands are up. */
function drawHand(figure: Figure, at: Point, angle: number, thumb: number, isOpen: boolean): void {
	if (isOpen)
		for (let across of [-1, 0, 1])
			figure.draw(
				flat(
					around(at, angle, [
						[2.4, across * 1.6 - 0.9],
						[7, across * 3],
						[2.4, across * 1.6 + 0.9],
					]),
					"w",
				),
			);
	figure.draw(
		flat(
			around(at, angle, [
				[0, thumb],
				[1.6, thumb * 3.8],
				[3, thumb * 3],
				[2.6, thumb],
			]),
			"S",
		),
		flat(
			around(at, angle, [
				[-0.4, -1.6],
				[1.4, -2.2],
				[3.6, -1.6],
				[3.6, 1.6],
				[1.4, 2.2],
				[-0.4, 1.6],
			]),
			"s",
		),
	);
}

/** An arm in a dark sleeve, full at the shoulder, with a wide red cuff before the hand. */
function drawArm(figure: Figure, side: number, hand: Point, angle: number, moment: Moment): void {
	let { isHurt, thrust, view } = moment;
	if (view === "up" && thrust === 0) return;
	let isSide = view === "side";
	let from = shoulderOf(moment, side, 14.2, 6.6);
	let to: Point = [hand[0], hand[1] + 1.4];
	let joints = jointsOf(from, to, bendOf(from, to, side, isSide) * 2);
	figure.draw(shaped(joints, [2.2, 2.4, 1.5, 2.3, 1.5], "abc"));
	let thumb = isSide ? -1 : side * (Math.abs(angle) > 90 ? 1 : -1);
	drawHand(figure, to, angle, thumb, thrust !== 0 && !isHurt);
	figure.draw(
		flat(
			around(to, angle, [
				[-2, -2],
				[0.2, -3],
				[0.2, 3],
				[-2, 2],
			]),
			"e",
		),
	);
}

/** His legs: full trousers, thin at the ankle, over long pointed shoes; as he glides they trail behind him. */
function drawLegs(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	let push = isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0;
	let isGliding = thrust > 0;
	let hip = FEET[1] - 8.5 + sink;
	for (let side of [-1, 1]) {
		let lifted = choose(0, [isGliding, side > 0 ? 4 : 1.5], [step * side > 0, 1.5]);
		let back = isGliding && isSide ? 4.4 : 0;
		let x = FEET[0] + side * (isSide ? 1 : 3) + (isSide ? step * side * 2.6 : 0) - back;
		let y = FEET[1] - lifted;
		let start = FEET[0] + push + side * (isSide ? 0.6 : 2.4);
		let knee = isSide ? 1.4 : side * 0.8;
		let joints: Point[] = [
			[start, hip],
			[start + knee * 0.6, hip + (y - hip) * 0.26],
			[(start + x) / 2 + knee, hip + (y - hip) * 0.5],
			[x, y - 2],
		];
		figure.draw(shaped(joints, [2.8, 2.7, 1.9, 1.3], "nN"));
		let toe = isSide ? 5 : 2.4;
		figure.draw(
			flat(
				[
					[x - 2, y - 2.6],
					[x + 1.6, y - 2.6],
					[x + toe, y - 0.6],
					[x + toe, y + 0.4],
					[x - 2.4, y + 0.4],
				],
				"N",
			),
		);
	}
}

const BUILD: Biped = {
	x: FEET[0],
	feet: FEET[1] - 8,
	leg: { length: 0, width: 0, apart: 0, tones: "n", foot: "n" },
	torso: { width: 5.4, height: 6.4, tones: "mn" },
	arm: { length: 8, width: -0.351, tones: "b", hand: "b" },
	shoulders: 5,
	neck: 4.8,
	style: "claw",
	back: (figure, at, moment) => {
		drawCape(figure, at, moment);
		if (moment.view !== "up") drawLegs(figure, moment);
	},
	clothes: drawSuit,
	head: drawHead,
	held: (figure, hand, angle, moment) =>
		drawArm(figure, moment.view === "up" ? 1 : -1, hand, angle, moment),
	other: (figure, hand, angle, moment) =>
		drawArm(
			figure,
			moment.view === "up" ? -1 : 1,
			hand,
			moment.view === "side" ? -angle : angle,
			moment,
		),
};

/** Draws him in a moment; from behind, his legs go under the cape. */
function drawVampire(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	if (moment.view === "up") drawLegs(figure, moment);
	return drawBiped(figure, BUILD, moment);
}

/** The Vampire. */
export const VAMPIRE: StyleCreature = {
	head: 36,
	drawing: {
		...SIZE,
		feet: FEET,
		shadow: 1.1,
		rest: "side",
		draw: drawVampire,
		palettes: coatsOf({
			a: "#686090",
			b: "#3c3660",
			c: "#262040",
			d: "#e84858",
			e: "#b02444",
			f: "#701834",
			s: "#f0ecf4",
			S: "#b4a8c8",
			h: "#6c6880",
			H: "#2c2838",
			m: "#807090",
			n: "#4c4060",
			N: "#302840",
			g: "#ffd870",
			x: "#ff3850",
		}),
	},
};
