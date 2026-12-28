/**
 * The valkyrie a spell of runes calls: a warrior of Odin in blue and gold, with a winged helmet, a braid, a spear
 * and a round shield with a rune. Her wings stay folded until she leaps or shelters somebody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, choose, curve, Figure, flat, limb, pixels, reach, rod } from "./figure";

/** The phase of a valkyrie who leaps, and the one of her beside whoever she looks after. */
export const LEAPS = 1;
export const TENDS = 2;

/** How open her wings are, from 0 to 1: folded, half open as she gathers a leap, and whole in the air. */
function openOf({ isHurt, phase, thrust }: Moment): number {
	if (phase === TENDS) return 0.85;
	if (phase !== LEAPS || isHurt) return isHurt ? 0.3 : 0;
	return thrust < 0 ? -thrust * 0.7 : choose(0, [thrust > 0, 1]);
}

/** A place between two, by a share from 0 to 1. */
function mixed([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** One wing from its root: its bone, and two rows of feathers that fan out as it opens. */
function drawWing(figure: Figure, [x, y]: Point, side: number, open: number): void {
	let at = (folded: Point, spread: Point): Point => {
		let [across, down] = mixed(folded, spread, open);
		return [x + across * side, y + down];
	};
	let root = at([2, 0], [2, 0]);
	let elbow = at([7.6, -7.4], [11, -11]);
	let tip = at([10.6, -1], [25, -13]);
	let bone = (share: number): Point =>
		share < 0.5 ? mixed(root, elbow, share * 2) : mixed(elbow, tip, share * 2 - 1);
	let feathers = (from: number, count: number, long: Point, wide: number, tones: string): Shape[] =>
		Array.from({ length: count }, (_, index) => {
			let share = from + ((1 - from) * index) / (count - 1);
			let start = bone(share);
			let [down, out] = [long[0] + (long[1] - long[0]) * share, share ** 2 * open * 9 + 1];
			return limb([start, [start[0] + side * out, start[1] + down]], wide, wide * 0.55, tones);
		});
	figure.draw(...feathers(0.1, 7, mixed([12, 17], [15, 12], open) as Point, 2, "uU"));
	figure.mark(...feathers(0.1, 6, mixed([7, 10], [8, 6], open) as Point, 1.9, "wu"));
	figure.mark(limb([root, elbow, tip], 1.9, 1.4, "w"));
}

/** Both wings behind her, or the near one from the side with the far one past it. */
function drawWings(figure: Figure, [x, y]: Point, moment: Moment): void {
	let open = openOf(moment);
	let sway = moment.step * 0.5;
	if (moment.view === "side") {
		if (open > 0.4) drawWing(figure, [x + 1, y - 6], -0.72, open);
		drawWing(figure, [x - 2, y - 4 + sway], -1, open);
		return;
	}
	for (let side of [-1, 1]) drawWing(figure, [x + side * 1.5, y - 4 + sway * side], side, open);
}

/** Her braid, tied in gold, which swings with her steps. */
function drawBraid(figure: Figure, joints: ReadonlyArray<Point>): void {
	let along = curve(joints);
	figure.draw(limb(along, 2, 1.3, "h"));
	figure.mark(
		...along.filter((_, index) => index % 2 === 1).map(([x, y]) => ball(x + 0.6, y, 1, 0.6, "H")),
	);
	let [x, y] = along.at(-1)!;
	figure.draw(ball(x, y + 1.6, 1.3, 1.6, "hH"));
	figure.mark(limb([along.at(-1)!, [x, y - 0.4]], 1.2, 1.2, "y"));
}

/** Her eyes: calm at rest, narrow as she strikes, and shut as she is hurt or looks after somebody. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, isHurt, isTired, phase, thrust, view } = moment;
	let isShut = isHurt || phase === TENDS || (isTired && frame === 1);
	let eye = choose(["k", "e", "e"], [isShut, ["", "", "k"]], [thrust !== 0, ["", "k", "e"]]);
	if (isShut) eye = ["..", "..", "kk"];
	let [left, top] = [Math.round(x), Math.round(y)];
	if (view === "side") {
		figure.mark(pixels(eye, left + 3, top - 1), pixels(["r"], left + 1, top + 3));
		figure.mark(pixels([thrust > 0 || isHurt ? "k" : "S"], left + 5, top + 4));
		return;
	}
	figure.mark(
		pixels(eye, left - 4 + (isShut ? 0 : 1), top - 1),
		pixels(eye, left + 2, top - 1),
		pixels(["r"], left - 4, top + 2),
		pixels(["r"], left + 3, top + 2),
		pixels([thrust > 0 || isHurt ? "kk" : "SS"], left - 1, top + 3),
	);
}

/** Her helmet: steel with a band and a crest of gold, and a white wing at each temple. */
function drawHelmet(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let isSide = view === "side";
	let front = isSide ? 1 : 0;
	let brow = y - 2.2;
	figure.draw(
		flat(
			[
				[x - 6.8, brow + (view === "up" ? 3 : 0.6)],
				[x - 6.4, y - 5.6],
				[x - 3.6, y - 9],
				[x, y - 10],
				[x + 3.6, y - 9],
				[x + 6.4, y - 5],
				[x + 6.8 + front * 0.6, brow + (view === "up" ? 3 : 0.6)],
			],
			"n",
		),
	);
	figure.mark(
		flat(
			[
				[x - 5.6, y - 4],
				[x - 3, y - 7.6],
				[x + 0.4, y - 8.4],
				[x - 1.4, y - 4],
			],
			"m",
		),
		flat(
			[
				[x + 3.4, y - 8],
				[x + 6, y - 5],
				[x + 6.4, y - 3],
				[x + 3.6, y - 3],
			],
			"N",
		),
		limb(
			[
				[x - 6.2, brow - 0.6 + (view === "up" ? 2.4 : 0)],
				[x + 6.4 + front * 0.6, brow - 0.6 + (view === "up" ? 2.4 : 0)],
			],
			1,
			1,
			"yY",
		),
		limb(
			[
				[x + front, y - 9.6],
				[x + front * 5, brow - 1],
			],
			0.8,
			0.8,
			"y",
		),
	);
	if (view !== "up") {
		let nose = x + front * 5.4;
		figure.mark(
			flat(
				[
					[nose - 1, brow - 0.4],
					[nose + 1, brow - 0.4],
					[nose, brow + 2],
				],
				"y",
			),
		);
	}
	for (let side of isSide ? [-1] : [-1, 1]) {
		let root: Point = isSide ? [x - 1, y - 3.6] : [x + side * 6.4, y - 3.6];
		let plume = (out: number, up: number, wide: number): Shape =>
			limb([root, [root[0] + side * out, root[1] - up]], 1.6, wide, "wu");
		figure.draw(plume(6.4, 2.4, 0.7), plume(5.6, 5.6, 0.7), plume(3.6, 8.6, 0.6));
		figure.draw(ball(root[0], root[1], 1.7, 1.7, "yY"));
	}
}

/** Where her spear points: up at rest, and at her foe from the moment she draws it back. */
function aimOf({ isHurt, phase, thrust, view }: Moment): number {
	if (thrust === 0 || isHurt) return isHurt ? 24 : 0;
	let dive = phase === LEAPS && thrust > 0 ? 14 : 0;
	return { down: 180, side: 90 + dive, up: 0 }[view];
}

const WARRIOR: Biped = {
	x: 38,
	feet: 58,
	leg: { length: 11, width: 2, apart: 3, tones: "de", foot: "yY" },
	torso: { width: 5.8, height: 7, tones: "abc" },
	arm: { length: 8.6, width: 1.7, tones: "sS", hand: "sS" },
	shoulders: 5.8,
	neck: 8.8,
	style: "thrust",
	trails: LEAPS,
	back: drawWings,
	clothes: (figure, [x, y], { step, thrust, view }) => {
		let isSide = view === "side";
		let [flare, sway] = [Math.abs(thrust) * 1.6, step * 0.9];
		let wide = isSide ? 5 : 6;
		figure.draw(
			flat(
				[
					[x - wide + 0.6, y + 2],
					[x + wide - 0.6, y + 2],
					[x + wide + 2.6 + flare + sway, y + 10],
					[x + wide * 0.4 + sway, y + 11.4],
					[x - wide * 0.4 + sway, y + 11.4],
					[x - wide - 2.6 - flare + sway, y + 10],
				],
				"b",
			),
		);
		for (let fold of [-0.75, 0, 0.75])
			figure.mark(
				limb(
					[
						[x + fold * wide * 0.8, y + 4],
						[x + fold * (wide + 2) + sway, y + 9],
					],
					0.7,
					0.9,
					fold < 0 ? "a" : "c",
				),
			);
		figure.mark(
			limb(
				[
					[x - wide - 1.6 - flare + sway, y + 9.6],
					[x + sway, y + 10.8],
					[x + wide + 1.6 + flare + sway, y + 9.6],
				],
				0.7,
				0.7,
				"y",
			),
			limb(
				[
					[x - wide + 1, y + 2.6],
					[x + wide - 1, y + 2.6],
				],
				1.1,
				1.1,
				"yY",
			),
		);
		if (view === "up") return;
		let front = isSide ? 1.4 : 0;
		figure.mark(
			ball(x + front, y - 2.4, isSide ? 3.4 : 4.6, 4.2, "mnN"),
			limb(
				[
					[x + front - (isSide ? 2.6 : 3.8), y - 5.4],
					[x + front, y - 3.6],
					[x + front + (isSide ? 2.6 : 3.8), y - 5.4],
				],
				0.6,
				0.6,
				"y",
			),
			ball(x + front, y - 2.6, 1.1, 1.1, "x"),
		);
	},
	head: (figure, [x, y], moment) => {
		let { step, view } = moment;
		let isSide = view === "side";
		let swing = step * 1.2;
		if (isSide)
			drawBraid(figure, [
				[x - 4, y + 2],
				[x - 6.4, y + 7],
				[x - 7 - swing, y + 13],
			]);
		figure.draw(ball(x - (isSide ? 1.4 : 0), y + 0.6, 6.6, 6, "hH"));
		if (view !== "up") {
			figure.draw(ball(x + (isSide ? 1.6 : 0), y + 1.2, 5.2, 4.8, "sS"));
			let locks = isSide ? [[-2.6, 0]] : [[-5.2, 0] as const, [5.2, 0] as const];
			for (let [across] of locks)
				figure.mark(
					limb(
						[
							[x + across!, y - 2],
							[x + across! * 1.04, y + 4],
						],
						1.1,
						0.6,
						across! < 0 ? "h" : "H",
					),
				);
			drawFace(figure, [x, y + 1.6], moment);
		}
		drawHelmet(figure, [x, y], moment);
		if (view === "up")
			drawBraid(figure, [
				[x, y + 5],
				[x + swing * 0.5, y + 11],
				[x + swing, y + 18],
			]);
		if (view === "down")
			drawBraid(figure, [
				[x + 5.8, y + 4.4],
				[x + 6.4, y + 9],
				[x + 5 + swing * 0.5, y + 14],
			]);
	},
	held: (figure, hand, _angle, moment) => {
		let angle = aimOf(moment);
		let end = moment.thrust === 0 ? 17 : 15;
		figure.draw(rod(hand, angle, -13, end, 0.9, "gG"));
		figure.mark(rod(hand, angle, -2.4, 2.4, 1, "Y"));
		let neck = reach(hand, angle, end);
		let blade = (out: number, up: number): Point => reach(reach(neck, angle, up), angle + 90, out);
		figure.draw(flat([blade(-3, 3), blade(0, 0), blade(3, 3), blade(0, 11)], "m"));
		figure.mark(
			flat([blade(0, 0.6), blade(3, 3), blade(0, 11)], "n"),
			rod(neck, angle, -1, 1, 1.5, "y"),
		);
	},
	other: (figure, [x, y], _angle, moment) => {
		let { phase, view } = moment;
		if (phase === TENDS) {
			figure.mark(
				ball(x, y - 1, 5, 5, "i"),
				ball(x, y - 1, 3, 3, "x"),
				ball(x, y - 1, 1.6, 1.6, "w"),
			);
			return;
		}
		let wide = view === "side" ? 5 : 6.6;
		let middle: Point = [x + (view === "side" ? 1 : 0), y - 1.6];
		if (view === "up") {
			figure.draw(ball(...middle, wide, 6.6, "gG"));
			figure.mark(rod(middle, 90, -4, 4, 0.7, "Y"));
			return;
		}
		figure.draw(ball(...middle, wide, 6.6, "yY"));
		figure.mark(ball(...middle, wide - 1.4, 5.2, "abc"));
		let sign =
			view === "side"
				? [".x.", "xxx", ".x.", ".x.", ".x."]
				: ["..x..", ".xxx.", "x.x.x", "..x..", "..x..", "..x.."];
		figure.mark(
			pixels(sign, Math.round(middle[0] - sign[0]!.length / 2), Math.round(middle[1] - 3)),
		);
	},
};

/** The valkyrie. */
export const valkyrie: CreatureDrawing = {
	width: 76,
	height: 70,
	feet: [38, 58],
	shadow: 1.2,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(76, 70), WARRIOR, moment),
	palettes: coatsOf({
		w: "#ffffff",
		u: "#d4def8",
		U: "#94a4d8",
		k: "#1c1830",
		e: "#3c6cd8",
		x: "#e4ecff",
		i: "#7c9cff",
		a: "#7ca4ff",
		b: "#4468d0",
		c: "#2c3c8c",
		d: "#5c4c6c",
		m: "#f0f4ff",
		n: "#b4c0dc",
		N: "#7480a8",
		y: "#ffd860",
		Y: "#c8883c",
		g: "#b88850",
		G: "#74502c",
		h: "#f09850",
		H: "#b05c30",
		s: "#ffd8b8",
		S: "#dc9c80",
		r: "#ffa898",
	}),
};
