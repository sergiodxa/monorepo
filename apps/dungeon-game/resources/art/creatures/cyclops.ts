/**
 * The cyclops a spell of water calls: a huge son of the sea in a fleece, with a single eye, who lifts a rock over his
 * head or a foot off the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, choose, Figure, flat, limb } from "./figure";

/** The phase of a cyclops who throws a rock; in the other one he stamps. */
export const THROWS = 1;

/** Tufts of a fleece along a line, each lit from above. */
function fleece([x, y]: Point, wide: number, count: number, size: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let side = count === 1 ? 0 : (index / (count - 1)) * 2 - 1;
		return ball(x + side * wide, y + (index % 2) * 1.2, size, size * 0.9, "def");
	});
}

/** The eye in the middle of his forehead: it looks where he faces, narrows as he gathers and closes as he is hurt. */
function drawEye(
	figure: Figure,
	[x, y]: Point,
	{ frame, isHurt, isTired, pose, thrust, view }: Moment,
): void {
	if (isHurt) {
		figure.mark(
			limb(
				[
					[x - 4, y - 1.4],
					[x, y + 0.6],
					[x + 4, y - 1.4],
				],
				0.9,
				0.9,
				"o",
			),
		);
		return;
	}
	let isBlinking = isTired && frame === 1;
	let open = isBlinking ? 1.2 : choose(3.8, [isTired, 2.6], [thrust < 0, 3], [thrust > 0, 4.2]);
	figure.draw(ball(x, y, 5, open, "w"));
	let look = pose === "idle" && frame === 1 ? 0.4 : 0;
	if (open > 2)
		figure.mark(
			ball(x + look, y + 0.2, 2.6, Math.min(2.6, open - 0.4), "x"),
			ball(x + look, y + 0.3, 1.3, 1.5, "k"),
			ball(x - 1.1, y - 1.1, 0.8, 0.7, "w"),
		);
	let frown = thrust < 0 ? 1.6 : 0;
	let front = view === "side" ? 3.6 : 5.4;
	figure.draw(
		limb(
			[
				[x - 5.4, y - open - 1.6],
				[x, y - open - 1 + frown],
				[x + front, y - open - 1.6],
			],
			1.1,
			1.1,
			"c",
		),
	);
}

/** His mouth: two tusks at rest, and wide open as he strikes. */
function drawMouth(figure: Figure, [x, y]: Point, { isHurt, thrust }: Moment): void {
	if (thrust > 0 || isHurt) {
		figure.mark(ball(x, y + 0.6, 4, 2.4, "k"), ball(x, y + 2, 2.2, 0.8, "t"));
	} else
		figure.mark(
			limb(
				[
					[x - 4, y],
					[x, y + 0.8],
					[x + 4, y],
				],
				0.6,
				0.6,
				"o",
			),
		);
	for (let side of [-1, 1]) {
		figure.mark(
			flat(
				[
					[x + side * 3.6 - 1, y + 0.8],
					[x + side * 3.6 + 1, y + 0.8],
					[x + side * 3.4, y - 2],
				],
				"w",
			),
		);
	}
}

/** His beard of seaweed, whose strands sway as he walks. */
function drawBeard(figure: Figure, [x, y]: Point, { frame, step }: Moment, wide: number): void {
	let strands = Array.from({ length: 5 }, (_, index) => {
		let side = index / 2 - 1;
		let sway = step * 0.8 + (frame % 2) * 0.4;
		return limb(
			[
				[x + side * wide, y - 1],
				[x + side * wide * 0.9 + sway, y + 5 - Math.abs(side) * 2.4],
			],
			1.8,
			0.7,
			"gG",
		);
	});
	figure.draw(...strands);
}

/** Whether he has the rock up over his head. */
function isLifting({ isHurt, phase, thrust }: Moment): boolean {
	return phase === THROWS && thrust <= -1 && !isHurt;
}

/** The rest of an arm that reaches up to hold the rock, from where the arm of the pose ends. */
function drawForearm(figure: Figure, [x, y]: Point, middle: number): void {
	let side = Math.sign(x - middle);
	let grip: Point = [middle + side * 14, y - 13];
	figure.draw(limb([[x, y], grip], 3.7, 3.3, "abc"), ball(grip[0], grip[1], 3.8, 3.6, "abc"));
}

const GIANT: Biped = {
	x: 40,
	feet: 78,
	leg: { length: 14, width: 4.6, apart: 7, tones: "abc", foot: "ab" },
	torso: { width: 13, height: 11, tones: "abc" },
	arm: { length: 14.5, width: 3.6, tones: "abc", hand: "abc" },
	shoulders: 13.4,
	neck: 8.4,
	style: "claw",
	stamps: true,
	back: (figure, [x, y], { view }) => {
		if (view === "down") return;
		let away = view === "side" ? -8 : 0;
		figure.draw(
			...fleece([x + away * 0.7, y - 7], view === "side" ? 5 : 11, view === "side" ? 3 : 6, 3.8),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		let isSide = view === "side";
		if (!isSide)
			figure.mark(
				limb(
					[
						[x - 5, y - 2.6],
						[x, y - 1.6],
						[x + 5, y - 2.6],
					],
					0.6,
					0.6,
					"c",
				),
			);
		let wide = isSide ? 9 : 11;
		figure.draw(
			flat(
				[
					[x - wide, y + 5],
					[x + wide, y + 5],
					[x + wide - 1, y + 13],
					[x + 3, y + 15],
					[x - 4, y + 13.4],
					[x - wide + 1, y + 14],
				],
				"e",
			),
			...fleece([x, y + 6], wide - 1.4, isSide ? 5 : 7, 3),
		);
		figure.mark(
			ball(x - 5, y + 10.6, 1.8, 1.2, "d"),
			ball(x + 3, y + 11.4, 1.8, 1.2, "d"),
			ball(x + 7, y + 9.8, 1.4, 1, "f"),
		);
		if (view === "up") return;
		let strap: Point[] = isSide
			? [
					[x - 5, y - 9],
					[x + 6, y + 4],
				]
			: [
					[x - 10, y - 7],
					[x + 9, y + 4],
				];
		figure.draw(limb(strap, 1.5, 1.5, "gG"));
		figure.draw(
			ball((strap[0]![0] + strap[1]![0]) / 2, (strap[0]![1] + strap[1]![1]) / 2, 2.2, 2, "wd"),
		);
	},
	head: (figure, [x, y], moment) => {
		let { view } = moment;
		let isSide = view === "side";
		for (let side of isSide ? [-0.5] : [-1, 1]) {
			figure.draw(
				flat(
					[
						[x + side * 9, y - 2],
						[x + side * 14, y - 4.6],
						[x + side * 11.6, y + 2],
						[x + side * 8, y + 3],
					],
					"b",
				),
			);
		}
		figure.draw(ball(x, y, 10.6, 10.4, "abc"), ball(x + (isSide ? 2 : 0), y + 5.4, 8.4, 5.6, "bc"));
		if (view === "up") {
			figure.mark(
				limb(
					[
						[x - 5, y + 5],
						[x, y + 6.4],
						[x + 5, y + 5],
					],
					0.7,
					0.7,
					"c",
				),
			);
			drawTopknot(figure, [x, y - 9], moment);
			return;
		}
		let nose = isSide ? 5 : 0;
		drawBeard(figure, [x + (isSide ? 3 : 0), y + 9], moment, isSide ? 5 : 7);
		drawEye(figure, [x + nose, y - 1.6], moment);
		figure.mark(ball(x + nose * 1.6, y + 3.6, 1.7, 1.1, "bc"));
		drawMouth(figure, [x + nose * 0.9, y + 6.6], moment);
		drawTopknot(figure, [x - (isSide ? 2 : 0), y - 9], moment);
	},
	held: (figure, [x, y], _angle, moment) => {
		if (!isLifting(moment)) return;
		let middle = moment.view === "side" ? x + 1 : GIANT.x;
		let foot = y - 8;
		let at = (across: number, up: number): Point => [middle + across, foot - up];
		figure.draw(
			flat(
				[at(-15, 5), at(-12, 15), at(-1, 20), at(11, 16), at(15.6, 6), at(8, -1), at(-8, -1)],
				"R",
			),
			flat([at(-14, 6), at(-11, 14.4), at(-1, 19), at(8, 15), at(4, 7), at(-6, 3)], "r"),
			flat([at(-11, 10), at(-9.4, 14), at(-1, 18.4), at(-2, 13)], "u"),
		);
		figure.mark(limb([at(7, 12), at(4, 7), at(7.6, 3)], 0.7, 0.7, "k"));
		drawForearm(figure, [x, y], middle);
	},
	other: (figure, hand, _angle, moment) => {
		if (isLifting(moment)) drawForearm(figure, hand, moment.view === "side" ? hand[0] : GIANT.x);
	},
};

/** The seaweed tied on top of his head. */
function drawTopknot(figure: Figure, [x, y]: Point, { frame, step }: Moment): void {
	let sway = step + (frame % 2) * 0.5;
	figure.draw(
		limb(
			[
				[x, y],
				[x - 2 + sway, y - 4],
				[x - 5 + sway, y - 5],
			],
			1.8,
			0.7,
			"gG",
		),
		limb(
			[
				[x, y],
				[x + 2 + sway, y - 4.6],
				[x + 5 + sway, y - 4],
			],
			1.8,
			0.7,
			"gG",
		),
		limb(
			[
				[x, y],
				[x + sway * 0.6, y - 6],
			],
			1.9,
			0.8,
			"gG",
		),
	);
}

/** The cyclops. */
export const cyclops: CreatureDrawing = {
	width: 80,
	height: 84,
	feet: [40, 78],
	shadow: 2.1,
	rest: "back",
	draw: (moment) => drawBiped(new Figure(80, 84), GIANT, moment),
	palettes: coatsOf({
		w: "#ffffff",
		k: "#201430",
		x: "#ffd048",
		a: "#b4dcc0",
		b: "#74a89c",
		c: "#46707c",
		d: "#fff8e8",
		e: "#dcccb0",
		f: "#a08c80",
		g: "#58a860",
		G: "#2c6858",
		j: "#58b8f0",
		u: "#d8d0c0",
		r: "#989088",
		R: "#605c68",
		t: "#d86878",
	}),
};
