/**
 * The spells of lightning: a spark that flies, the line that jumps from one foe to the next, and the
 * clouds of the storm with their bolts and the charge they leave, and the being that comes down with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";

import { ball, limb } from "../creatures/figure";
import { snap } from "../sprite";

import type { Animation, Effect } from "./effect";

import { animate, around, jagged, LIGHTNING, patch, rays, ring, scatter } from "./effect";

/** Draws a jagged line with its light around it. */
function drawBolt(effect: Effect, joints: ReadonlyArray<Point>, width: number): void {
	effect.draw(limb(joints, width * 2.1, width * 1.7, "v"));
	effect.mark(limb(joints, width * 1.3, width, "y"), limb(joints, width * 0.6, width * 0.45, "w"));
}

/** A burst of sparks around what lightning touched. */
function crackle(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 10);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		LIGHTNING,
		(effect, frame) => {
			let share = frame / (frames - 1);
			if (frame === 0) {
				effect.draw(
					...rays(8, 0, radius * 0.9, radius * 0.15, "y"),
					ball(0, 0, radius * 0.45, radius * 0.45, "y"),
				);
				effect.mark(
					ball(0, 0, radius * 0.34, radius * 0.34, "w"),
					...rays(8, 0, radius * 0.6, radius * 0.07, "w"),
				);
				return;
			}
			for (let index = 0; index < 6; index++) {
				let turn = (index + 0.4 + frame * 0.21) / 6;
				let [from, to] = [
					around(turn, radius * share * 0.62),
					around(turn + 0.03, radius * (0.72 + share * 0.28)),
				];
				let joints = jagged(from, to, 3, radius * 0.17, frame + index);
				effect.draw(limb(joints, 1.2 - share * 0.5, 0.6, share > 0.8 ? "v" : "y"));
				if (share < 0.8) effect.mark(limb(joints, 0.5, 0.3, "w"));
			}
			if (share < 0.6) effect.mark(ball(0, 0, radius * 0.24, radius * 0.24, "w"));
		},
	);
}

/** A spark that flies to the right, by its middle. */
const flight = animate(
	{ width: 30, height: 18, anchor: [20, 9], frames: 4, rate: 18, loops: true },
	LIGHTNING,
	(effect, frame) => {
		drawBolt(effect, jagged([-17, 0], [0, 0], 4, 4.4, frame + 2), 0.75);
		effect.draw(
			...rays(4, 0, frame % 2 === 0 ? 7.6 : 6, 1.7, "y", frame % 2 === 0 ? 0 : 0.5),
			ball(0, 0, 3.8, 3.8, "y"),
		);
		effect.mark(ball(0, 0, 2.7, 2.7, "w"), ...rays(4, 0, 5, 0.8, "w", frame % 2 === 0 ? 0 : 0.5));
	},
);

/** A piece of a lightning line: a rectangle in units, with its color. */
export interface Stroke {
	x: number;
	y: number;
	width: number;
	height: number;
	color: string;
}

/** The widths of a lightning line from its light to its heart, in units. */
const STROKES = [
	{ size: 4, color: LIGHTNING.V! },
	{ size: 2.5, color: LIGHTNING.y! },
	{ size: 1, color: LIGHTNING.w! },
];

/**
 * The line of lightning between two places, whatever their distance, as rectangles on whole pixels to
 * fill in order. Another step gives another shape: change it about 20 times a second.
 */
export function lightningBetween(from: Point, to: Point, step: number): Stroke[] {
	let bends = Math.max(3, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 9));
	let joints = jagged(from, to, bends, 5, step);
	let places = joints.slice(1).flatMap((end, index) => {
		let start = joints[index]!;
		let count = Math.max(1, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1])));
		return Array.from({ length: count + 1 }, (_, at): Point => [
			start[0] + ((end[0] - start[0]) * at) / count,
			start[1] + ((end[1] - start[1]) * at) / count,
		]);
	});
	return STROKES.flatMap(({ color, size }) =>
		places.map(([x, y]) => ({
			x: snap(x - size / 2),
			y: snap(y - size / 2),
			width: size,
			height: size,
			color,
		})),
	);
}

/** Dark clouds that drift under the ceiling, and light up from inside once in a while. */
const clouds = animate(
	{ width: 132, height: 44, anchor: [66, 22], frames: 6, rate: 5, loops: true },
	LIGHTNING,
	(effect, frame) => {
		let isLit = frame === 4;
		let drift = [0, 1, 2, 2, 1, 0][frame]!;
		let puffs = Array.from({ length: 19 }, (_, index) => {
			let isFront = index >= 9;
			let x = isFront ? -50 + (index - 9) * 11.2 : -42 + index * 10.6;
			let size = (isFront ? 8 : 10) * (0.8 + scatter(index, 31) * 0.4);
			return {
				x: x + (isFront ? drift : -drift),
				y: (isFront ? 5 : -4) + Math.abs(x) * 0.06,
				size,
			};
		});
		/** The same clouds again, higher and smaller, are where the light touches them. */
		let layer = (up: number, less: number, key: string): Shape[] =>
			puffs.map(({ size, x, y }) => ball(x, y - up, (size - less) * 1.3, size - less, key));
		effect.draw(
			...layer(0, 0, isLit ? "V" : "K"),
			...layer(2.6, 1.6, isLit ? "v" : "C"),
			...layer(6, 4.4, isLit ? "w" : "c"),
		);
		if (isLit)
			effect.draw(
				limb(jagged([-26, 6], [-20, 20], 3, 3, 4), 0.9, 0.5, "y"),
				limb(jagged([22, 7], [30, 19], 3, 3, 6), 0.9, 0.5, "y"),
			);
	},
);

/** A bolt from the clouds to the floor, by the place it lands on. */
const strike = animate(
	{ width: 40, height: 132, anchor: [20, 122], frames: 4, rate: 20, loops: false },
	LIGHTNING,
	(effect, frame) => {
		let joints = jagged([4, -120], [0, 0], 9, 7, 40 + frame);
		if (frame === 3) {
			effect.mark(limb(joints, 0.6, 0.5, "v"));
			return;
		}
		let fork = joints[4]!;
		effect.draw(
			limb(
				jagged(fork, [fork[0] + (frame % 2 === 0 ? 11 : -11), fork[1] + 26], 3, 3, frame),
				1.2,
				0.5,
				"v",
			),
		);
		drawBolt(effect, joints, frame === 0 ? 1.1 : 1.6);
		effect.draw(...rays(7, 0, 12, 1.8, "y", 0.25), ball(0, 0, 5.6, 3.6, "y"));
		effect.mark(ball(0, 0, 4, 2.4, "w"));
	},
);

/** The place a bolt is about to land on. */
const sign = animate(
	{ width: 34, height: 34, anchor: [17, 17], frames: 3, rate: 3 / 0.22, loops: false },
	LIGHTNING,
	(effect, frame) => {
		effect.mark(
			patch(14, "D", "d"),
			ring(14 - frame * 3, 1.5, "y", 1, 6, frame / 12),
			ball(0, 0, 1 + frame, 1 + frame, "w"),
		);
	},
);

/** The floor a bolt left charged. */
const ground = animate(
	{ width: 34, height: 34, anchor: [17, 17], frames: 4, rate: 12, loops: true },
	LIGHTNING,
	(effect, frame) => {
		effect.mark(patch(14, "D", "d"));
		for (let arc of [0, 1, 2]) {
			let turn = arc / 3 + frame * 0.23;
			let joints = jagged(around(turn, 3 + arc), around(turn + 0.17, 12), 3, 2.6, frame * 3 + arc);
			effect.draw(limb(joints, 0.8, 0.5, "y"));
			effect.mark(limb(joints, 0.4, 0.3, "w"));
		}
	},
);

/** The spark: it flies, and it crackles on what it hits. */
const spark = { flight, impact: crackle(10, 4, 22) };

/** What the line of a chain leaves on each foe it reaches. The line itself is `lightningBetween`. */
const chainLightning = { impact: crackle(15, 5, 20) };

/** The storm: its clouds, the place a bolt will land on, the bolt, its burst and the charge it leaves. */
const storm = { clouds, sign, flight: strike, impact: crackle(14, 4, 20), area: ground };

/** Bolts fall one after another on the same place until somebody stands in it. */
const descends = animate(
	{ width: 56, height: 104, anchor: [28, 90], frames: 9, rate: 14, loops: false },
	LIGHTNING,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(patch(6 + 8 * Math.min(1, share * 2), "D", "d"));
		effect.mark(ring(8 + share * 16, 1.6 - share, share > 0.6 ? "v" : "y", 0.5, 7, share));
		if (frame < 7 && frame % 2 === 0) {
			let from: Point = [(scatter(frame, 3) - 0.5) * 34, -86];
			drawBolt(effect, jagged(from, [0, 0], 7, 6, 60 + frame), 1.5);
			effect.draw(...rays(7, 0, 11, 1.6, "y", frame / 9), ball(0, 0, 5, 3.4, "y"));
			effect.mark(ball(0, 0, 3.4, 2.2, "w"));
		}
		for (let index = 0; index < 5; index++) {
			let [x, y] = around(index / 5 + share * 0.4, 12, 0.5);
			let joints = jagged([x, y], [x * 0.8, y - 16 * (1 - share)], 3, 3, frame * 2 + index);
			effect.mark(limb(joints, 0.6, 0.3, share > 0.7 ? "v" : "y"));
		}
	},
);

/** The being of thunder: bolts bring it, it crackles where it leaps from, and it goes out in sparks. */
const thunderElemental = {
	rise: descends,
	impact: crackle(12, 4, 22),
	slam: crackle(28, 5, 20),
	falls: crackle(18, 6, 16),
};

/** What every spell of lightning shows. */
export const LIGHTNING_ANIMATIONS = {
	spark,
	"chain-lightning": chainLightning,
	storm,
	"thunder-elemental": thunderElemental,
} as const;
