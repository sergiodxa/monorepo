/**
 * The spells of threads: the needle and its trail, the net that waits on the floor and the silk it wraps with,
 * the knot over each tied foe, and what comes and goes with the giant spider.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILK, WEB } from "~/app/services/game/magic/branches/threads/balance";

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, curve, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import { animate, around, patch, ring, scatter } from "./effect";

/** The colors of threads: white silk with its lilac shade, and the gold it is sewn with. */
export const THREAD: Palette = {
	o: "#34203c",
	w: "#ffffff",
	i: "#f8f0e0",
	b: "#d4c4d0",
	B: "#94809c",
	y: "#ffd860",
	Y: "#d08c30",
	h: "#ffffff90",
	g: "#f8f0e060",
	G: "#ffd86058",
	d: "#34203c60",
	D: "#34203c38",
};

/** The spokes of a net, and how far each of its rings is. */
const NET = { spokes: 8, rings: [0.24, 0.46, 0.7, 0.94] } as const;

/** A thread that hangs between two points, drawn by its middle a little closer to the center. */
function hangs(from: Point, to: Point, sag: number, width: number, key: string): Shape {
	let middle: Point = [((from[0] + to[0]) / 2) * sag, ((from[1] + to[1]) / 2) * sag];
	return limb(curve([from, middle, to]), width, width, key);
}

/** Draws a net as far as a radius, with a knot of gold where its outer threads meet. */
function drawNet(effect: Effect, radius: number, turned: number, lit: number): void {
	let { rings, spokes } = NET;
	effect.mark(ball(0, 0, radius, radius, "D"));
	for (let spoke = 0; spoke < spokes; spoke++) {
		let end = around((spoke + turned) / spokes, radius);
		effect.mark(limb([[0, 0], end], 0.75, 0.75, "d"), limb([[0, 0], end], 0.5, 0.5, "b"));
	}
	for (let [index, share] of rings.entries()) {
		for (let spoke = 0; spoke < spokes; spoke++) {
			let from = around((spoke + turned) / spokes, radius * share);
			let to = around((spoke + 1 + turned) / spokes, radius * share);
			let isLit = (spoke + index) % spokes === lit;
			let resting = index === 3 ? "i" : "B";
			effect.mark(hangs(from, to, 0.9, 0.45, isLit ? "w" : resting));
		}
	}
	for (let spoke = 0; spoke < spokes; spoke++) {
		let [x, y] = around((spoke + turned) / spokes, radius * rings[3]);
		effect.draw(ball(x, y, 1.3, 1.3, spoke === lit ? "w" : "yY"));
	}
	effect.draw(ball(0, 0, 2, 2, "wy"));
}

/** A net that waits on the floor, with a light that goes along its threads. */
function waits(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 7, loops: true },
		THREAD,
		(effect, frame) => drawNet(effect, radius, 0.5, frame),
	);
}

/** A net that opens as it falls, thrown out from its middle and turning until it is flat. */
const opens: Animation = animate(
	{ width: 66, height: 66, anchor: [33, 33], frames: 6, rate: 18, loops: false },
	THREAD,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		let far = WEB.radius * Math.sqrt(share);
		drawNet(effect, far, 0.5 + (1 - share) * 1.6, -1);
		effect.mark(ring(far + 2, 2.4 * (1.1 - share), "h"));
		for (let index = 0; index < 8; index++) {
			let [x, y] = around((index + 0.5) / 8, far + 3);
			if (frame < 5) effect.mark(ball(x, y - 6 * Math.sin(share * Math.PI), 1, 1, "y"));
		}
	},
);

/** Loops of silk that close around whoever is caught, from the floor up. */
const wraps: Animation = animate(
	{ width: 40, height: 44, anchor: [20, 30], frames: 6, rate: 18, loops: false },
	THREAD,
	(effect, frame) => {
		let share = frame / 5;
		for (let loop = 0; loop < 4; loop++) {
			let isIn = share * 5 >= loop;
			if (!isIn) continue;
			let wide = 9 + 8 * Math.max(0, 1 - (share * 5 - loop) / 2);
			let up = 2 - loop * 6;
			let start = share * 1.4 + loop * 0.3;
			let turns = Array.from({ length: 9 }, (_, index): Point => {
				let [x, y] = around(start + (index / 8) * 0.8, wide, 0.34);
				return [x, y + up];
			});
			effect.draw(limb(turns, 0.4, 1, loop % 2 === 0 ? "w" : "i"));
		}
		for (let index = 0; index < 6; index++) {
			let [x, y] = around(index / 6 + 0.1, 6 + share * 13, 0.8);
			effect.mark(ball(x, y - 8, 1.3 * (1.1 - share), 1.3 * (1.1 - share), "y"));
		}
	},
);

/** The silk around a foe that cannot move: bands across it, and the ends that hold it to the floor. */
const cocoon: Animation = animate(
	{ width: 40, height: 40, anchor: [20, 32], frames: 4, rate: 8, loops: true },
	THREAD,
	(effect, frame) => {
		let tight = [0, 0.6, 0, -0.6][frame]!;
		for (let side of [-1, 1]) {
			for (let foot of [8, 14]) {
				let end: Point = [side * foot, 3 - (foot - 8) * 0.5];
				effect.mark(limb([[side * 5, -9 - foot * 0.4], end], 0.9, 0.9, "d"));
				effect.mark(limb([[side * 5, -9 - foot * 0.4], end], 0.5, 0.5, "i"));
				effect.draw(ball(end[0], end[1], 1.1, 1.1, "yY"));
			}
		}
		for (let band = 0; band < 4; band++) {
			let y = -2 - band * 5;
			let half = 7.6 + Math.sin((band / 3) * Math.PI) * 2 + (band % 2 === 0 ? tight : -tight);
			let lean = band % 2 === 0 ? 2 : -2;
			effect.draw(
				limb(
					curve([
						[-half, y - lean * 0.6],
						[0, y + 1.8],
						[half, y + lean * 0.6],
					]),
					1.1,
					1.1,
					band % 2 === 0 ? "wib" : "ib",
				),
			);
		}
	},
);

/** The needle on its way to the right, with its thread behind. */
const needleFlight: Animation = animate(
	{ width: 42, height: 14, anchor: [32, 7], frames: 4, rate: 14, loops: true },
	THREAD,
	(effect, frame) => {
		let wave = (x: number): Point => [x, Math.sin(x * 0.42 + (frame / 4) * Math.PI * 2) * 2];
		let tail = [-30, -26, -22, -18, -14, -10].map((x): Point => wave(x));
		effect.mark(limb(curve([...tail, [-6, 0]]), 0.4, 1.7, "g"));
		effect.mark(limb(curve([...tail, [-6, 0]]), 0.35, 0.6, "w"));
		effect.draw(
			limb(
				[
					[-6, 0],
					[2, 0],
					[8, 0],
				],
				1.9,
				0.5,
				"yY",
			),
		);
		effect.mark(
			ball(-4.6, 0, 1.1, 0.5, "o"),
			limb(
				[
					[-1, -0.6],
					[6, -0.1],
				],
				0.35,
				0.3,
				"w",
			),
		);
	},
);

/** A stitch where a thread touches a foe: two crossed threads that pull tight, and sparks of gold. */
function stitch(size: number): Animation {
	let side = size * 2 + 8;
	return animate(
		{ width: side, height: side, anchor: [side / 2, side / 2], frames: 5, rate: 18, loops: false },
		THREAD,
		(effect, frame) => {
			let share = frame / 4;
			let long = size * (1 - share * 0.55);
			for (let turn of [0.125, 0.375]) {
				let [from, to] = [around(turn, long), around(turn + 0.5, long)];
				effect.draw(limb([from, to], 1.3 - share * 0.6, 1.3 - share * 0.6, "w"));
			}
			if (frame < 3) effect.mark(ball(0, 0, 3.4 - frame, 3.4 - frame, "wy"));
			for (let index = 0; index < 8; index++) {
				let [x, y] = around((index + 0.5) / 8, size * (0.35 + share * 0.75));
				let grown = 1.2 * (1.15 - share);
				effect.mark(ball(x, y, grown, grown, index % 2 === 0 ? "y" : "i"));
			}
		},
	);
}

/** The knot over a foe that is tied: two loops of gold and the ends that wave under it. */
const knot: Animation = animate(
	{ width: 18, height: 16, anchor: [9, 9], frames: 4, rate: 6, loops: true },
	THREAD,
	(effect, frame) => {
		let sway = [0, 0.8, 0, -0.8][frame]!;
		for (let side of [-1, 1]) {
			effect.draw(
				limb(
					[
						[0, 0],
						[side * 2.4 + sway, 4.4],
					],
					0.9,
					0.6,
					"Y",
				),
				limb(
					curve([
						[0, 0],
						[side * 4.6, -3.6],
						[side * 5.8, 0],
						[0, 0.4],
					]),
					0.9,
					0.9,
					"y",
				),
			);
		}
		effect.draw(ball(0, 0, 1.5, 1.5, "wy"));
	},
);

/** The web the giant spider comes down from: it opens on the floor and its threads go up. */
const rises: Animation = animate(
	{ width: 76, height: 78, anchor: [38, 50], frames: 9, rate: 12, loops: false },
	THREAD,
	(effect, frame) => {
		let share = frame / 8;
		let far = 24 * Math.min(1, 0.35 + share * 1.4);
		let fades = share > 0.75;
		effect.mark(patch(far, fades ? "D" : "d", "D"));
		for (let spoke = 0; spoke < 10; spoke++) {
			let end = around(spoke / 10, far, 0.62);
			effect.mark(limb([[0, 0], end], 0.5, 0.5, fades ? "g" : "i"));
			for (let circle of [0.4, 0.7, 0.98]) {
				let from = around(spoke / 10, far * circle, 0.62);
				let to = around((spoke + 1) / 10, far * circle, 0.62);
				let woven = circle > 0.9 ? "y" : "b";
				effect.mark(hangs(from, to, 0.92, 0.5, fades ? "g" : woven));
			}
		}
		let up = 46 * Math.max(0, 1 - share * 1.1);
		for (let index = 0; index < 6; index++) {
			let [x, y] = around(index / 6 + 0.08, 9 + index, 0.5);
			if (up > 2)
				effect.mark(
					limb(
						[
							[x, y - up],
							[x * 0.9, y],
						],
						0.4,
						0.6,
						"w",
					),
				);
			let [far2, down] = around(index / 6, 8 + share * 22, 0.6);
			effect.mark(ball(far2, down - 6 * Math.sin(share * Math.PI), 1.1, 1.1, "y"));
		}
	},
);

/** The giant spider coming undone: loops of thread that open and fall where it stood. */
const unravels: Animation = animate(
	{ width: 68, height: 60, anchor: [34, 42], frames: 9, rate: 13, loops: false },
	THREAD,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(patch(15, "D", "D"));
		for (let index = 0; index < 9; index++) {
			let [x, y] = around(index / 9, 5 + share * 17, 0.55);
			let high = 24 * scatter(index, 31) * (1 - share) ** 1.4;
			let wide = 6.5 * (1.15 - share * 0.6);
			let at: Point = [x, y - high];
			let start = scatter(index, 32) + share * 0.7;
			let loop = Array.from({ length: 7 }, (_, step): Point => {
				let [dx, dy] = around(start + (step / 6) * 0.8, wide, 0.6);
				return [at[0] + dx, at[1] + dy];
			});
			let width = 1.1 * (1.1 - share * 0.7);
			if (share < 0.7) effect.draw(limb(loop, width, width, index % 3 === 0 ? "y" : "w"));
			else effect.mark(limb(loop, width, width, index % 3 === 0 ? "G" : "h"));
		}
	},
);

/** The silk the giant spider leaves: a loose net, torn here and there. */
const silk: Animation = animate(
	{ width: 54, height: 54, anchor: [27, 27], frames: 4, rate: 4, loops: true },
	THREAD,
	(effect, frame) => {
		effect.mark(patch(SILK.radius, "D", "D"));
		let turns = Array.from({ length: 7 }, (_, index) => (index + scatter(index, 41) * 0.7) / 7);
		for (let [index, turn] of turns.entries()) {
			let far = SILK.radius * (0.8 + scatter(index, 42) * 0.2);
			effect.mark(limb([[0, 0], around(turn, far)], 0.4, 0.4, index === frame ? "i" : "h"));
			let next = index === 6 ? turns[0]! + 1 : turns[index + 1]!;
			for (let share of [0.4, 0.75]) {
				let [from, to] = [around(turn, far * share), around(next, SILK.radius * share * 0.92)];
				if (scatter(index, share * 100) > 0.2) effect.mark(hangs(from, to, 0.8, 0.4, "h"));
			}
		}
		for (let index = 0; index < 5; index++) {
			let [x, y] = around(index / 5 + 0.13, SILK.radius * (0.35 + scatter(index, 44) * 0.5));
			effect.mark(ball(x, y, 1, 1, index === frame ? "w" : "y"));
		}
	},
);

/** What every spell of threads shows. */
export const THREAD_ANIMATIONS = {
	needle: { flight: needleFlight, impact: stitch(9) },
	web: { area: waits(WEB.radius), wide: waits(WEB.wider), opens, impact: wraps, cocoon },
	"tied-fates": { impact: stitch(13), knot },
	"giant-spider": { rise: rises, falls: unravels, impact: stitch(11), silk },
} as const;
