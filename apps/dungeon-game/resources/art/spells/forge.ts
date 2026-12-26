/**
 * What the spells of the forge show: the sparks of a weapon worked again, a shield that turns, swords that
 * come down and stay in the floor, and an armor that comes together and apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, patch, puffs, rays, ring, scatter } from "./effect";

/** The colors of the forge: cold steel, and the light of metal that has just left the fire. */
export const FORGE: Palette = {
	o: "#241828",
	w: "#ffffff",
	s: "#dce4f0",
	m: "#98a4c0",
	M: "#5c6888",
	K: "#38385080",
	f: "#ffe070",
	r: "#f8903c",
	R: "#b04428",
	b: "#a87848",
	B: "#684430",
	h: "#ffe8b090",
	g: "#ffa85070",
	d: "#ff904050",
	D: "#ff904028",
};

/** The color of a spark by how much of its life has passed. */
function heatOf(age: number): string {
	if (age > 0.6) return "R";
	return age > 0.28 ? "r" : "f";
}

/** Sparks that leave a middle and fall as they cool. */
function sparks(count: number, far: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let out = Math.sqrt(share) * far * (0.55 + scatter(index, series) * 0.45);
		let [x, y] = around((index + scatter(index, series + 1) * 0.7) / count, out, 0.8);
		let fallen = share * share * far * 0.35;
		let size = 1.3 * (1.15 - share);
		return ball(x, y + fallen, size, size, heatOf(share));
	});
}

/** The blow that leaves a weapon enchanted: a star of light around the hands, and its sparks. */
const forging = animate(
	{ width: 64, height: 64, anchor: [32, 40], frames: 6, rate: 15, loops: false },
	FORGE,
	(effect, frame) => {
		let share = frame / 5;
		let at =
			(shape: Shape): Shape =>
			(x, y) =>
				shape(x, y + 9);
		if (frame < 3) {
			effect.mark(
				...rays(8, 0, 20 - frame * 3, 2.4 - frame * 0.6, frame === 0 ? "w" : "f", 0.5).map(at),
			);
		}
		effect.mark(ring(9 + share * 13, 2 - share, share > 0.5 ? "g" : "f", 0.5));
		effect.mark(...sparks(12, 27, share, 71).map(at));
	},
);

/** Embers that climb around whoever holds an enchanted weapon. */
const embers = animate(
	{ width: 40, height: 48, anchor: [20, 38], frames: 8, rate: 10, loops: true },
	FORGE,
	(effect, frame) => {
		for (let index = 0; index < 7; index++) {
			let climb = (frame / 8 + scatter(index, 73)) % 1;
			let [x, y] = around(index / 7, 11, 0.4);
			let size = 1.2 * (1 - climb) + 0.3;
			let sway = Math.sin((climb + index) * 6) * 1.5;
			effect.mark(ball(x + sway, y - 4 - climb * 24, size, size, heatOf(climb)));
		}
	},
);

/** The frames a turn of the shield takes. */
export const SHIELD_FRAMES = 16;

/**
 * A shield turned to each side of the character, from the right and clockwise: its face in front of them, its
 * straps behind and its rim at the sides.
 */
const shield = animate(
	{
		width: 24,
		height: 28,
		anchor: [12, 14],
		frames: SHIELD_FRAMES,
		rate: SHIELD_FRAMES,
		loops: true,
	},
	FORGE,
	(effect, frame) => {
		let angle = (frame / SHIELD_FRAMES) * Math.PI * 2;
		let isFace = Math.sin(angle) >= 0;
		let wide = 0.26 + Math.abs(Math.sin(angle)) * 0.74;
		let outline = (size: number): Point[] =>
			(
				[
					[-7, -8],
					[0, -9.5],
					[7, -8],
					[7, 0],
					[4.5, 5.5],
					[0, 10],
					[-4.5, 5.5],
					[-7, 0],
				] as const
			).map(([x, y]): Point => [x * size * wide, y * size]);
		let half = (side: number, size: number, key: string): Shape => {
			let whole = flat(outline(size), key);
			return Object.assign(
				((x, y) => (x * side >= 0 ? whole(x, y) : null)) as Shape,
				whole.box === undefined ? {} : { box: whole.box },
			);
		};
		effect.draw(flat(outline(1), isFace ? "f" : "R"));
		if (isFace) {
			effect.mark(half(-1, 0.78, "s"), half(1, 0.78, "m"));
			effect.mark(
				limb(
					[
						[0, -6],
						[0, 6.5],
					],
					1.1 * wide + 0.3,
					0.6,
					"r",
				),
				limb(
					[
						[-5 * wide, -2],
						[5 * wide, -2],
					],
					1.1,
					1.1,
					"r",
				),
				ball(0, -2, 2 * wide, 2, "f"),
			);
		} else {
			effect.mark(half(-1, 0.8, "b"), half(1, 0.8, "B"));
			effect.mark(
				limb(
					[
						[-4 * wide, -3],
						[4 * wide, -3],
					],
					0.8,
					0.8,
					"M",
				),
				limb(
					[
						[-3 * wide, 2.5],
						[3 * wide, 2.5],
					],
					0.8,
					0.8,
					"M",
				),
			);
		}
	},
);

/** A sword with its point down on a place, sunk in the floor by a share of its blade. */
function sword([x, y]: Point, sunk: number, isHot: boolean): Shape[] {
	let long = 19 * (1 - sunk);
	let guard = y - long;
	let edge = isHot ? "f" : "s";
	let tip: Point[] = sunk > 0 ? [[x, y]] : [[x, y + 3]];
	return [
		flat(
			[
				[x - 2.2, guard],
				...tip.map(([a, b]): Point => [a - (sunk > 0 ? 2 : 0), b]),
				...tip.map(([a, b]): Point => [a, b]),
				[x, guard],
			],
			edge,
		),
		flat(
			[
				[x, guard],
				...tip,
				...tip.map(([a, b]): Point => [a + (sunk > 0 ? 2 : 0), b]),
				[x + 2.2, guard],
			],
			isHot ? "r" : "m",
		),
		limb(
			[
				[x - 5, guard],
				[x + 5, guard],
			],
			1.3,
			1.3,
			"r",
		),
		limb(
			[
				[x, guard - 1],
				[x, guard - 5.5],
			],
			1.1,
			1.1,
			"B",
		),
		ball(x, guard - 6.6, 1.6, 1.6, "f"),
	];
}

/** The light on the floor where a sword is about to come down. */
const sign = animate(
	{ width: 34, height: 24, anchor: [17, 12], frames: 4, rate: 12, loops: true },
	FORGE,
	(effect, frame) => {
		effect.mark(ring(14, 1.2, "g", 0.62, 9, frame / 36), ball(0, 0, 8, 5, "D"));
		effect.mark(ball(0, 0, 3 + (frame % 2), 1.8 + (frame % 2) * 0.6, "d"));
	},
);

/** A sword on its way down, with the light it tears from the air. */
const dropping = animate(
	{ width: 20, height: 62, anchor: [10, 56], frames: 2, rate: 16, loops: true },
	FORGE,
	(effect, frame) => {
		for (let side of [-1, 0, 1]) {
			let top = -34 - (side === 0 ? 16 : 6) - frame * 3;
			effect.mark(
				limb(
					[
						[side * 3, -20],
						[side * 2.4, top],
					],
					side === 0 ? 1.6 : 0.8,
					0.3,
					side === 0 ? "h" : "g",
				),
			);
		}
		effect.draw(...sword([0, 0], 0, true));
	},
);

/** A sword that lands: the floor gives, and sparks jump from the blade. */
const landing = animate(
	{ width: 46, height: 44, anchor: [23, 28], frames: 5, rate: 16, loops: false },
	FORGE,
	(effect, frame) => {
		let share = (frame + 1) / 5;
		if (frame < 2) effect.mark(...rays(7, 2, 13 - frame * 3, 1.8, frame === 0 ? "w" : "f", 0.25));
		effect.mark(ring(14 * Math.min(1, 0.5 + share * 0.5), 1.8, share > 0.6 ? "g" : "r", 0.62));
		if (share < 0.9) effect.mark(...puffs(6, 7 + share * 4, 2.6 * (1.1 - share), "hg", share));
		effect.mark(...sparks(9, 19, share, 77));
	},
);

/** A sword that stays in the floor, with its heat leaving it. */
const planted = animate(
	{ width: 34, height: 36, anchor: [17, 26], frames: 4, rate: 8, loops: true },
	FORGE,
	(effect, frame) => {
		effect.mark(ball(0, 0, 15, 9, "D"), ring(15, 1.2, "g", 0.6, 7, frame / 28));
		effect.mark(patch(4.6, "K", "K"));
		effect.draw(...sword([0, 0], 0.22, frame % 4 === 0));
		let glint = (frame / 4) * 12;
		effect.mark(ball(-0.8, -glint - 2, 0.8, 1.6, "w"));
	},
);

/** A piece of armor in the air: a plate, a glove or a helmet, turned as it goes. */
function piece([x, y]: Point, kind: number, size: number): Shape[] {
	if (kind % 3 === 0) {
		return [
			ball(x, y, 4.2 * size, 3.6 * size, "smM"),
			limb(
				[
					[x - 2 * size, y],
					[x + 2 * size, y],
				],
				0.7,
				0.7,
				"R",
			),
		];
	}
	if (kind % 3 === 1) return [ball(x, y, 3.2 * size, 2.4 * size, "smM")];
	return [
		limb(
			[
				[x - 2.4 * size, y - 1],
				[x + 2.4 * size, y + 1],
			],
			1.7 * size,
			1.4 * size,
			"smM",
		),
	];
}

/** Plates that climb from a circle of embers to where a body would be. */
const rise: Animation = animate(
	{ frames: 9, rate: 12, loops: false, width: 76, height: 72, anchor: [38, 54] },
	FORGE,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		effect.mark(ball(0, 0, 22 * Math.min(1, share * 2.4), 10 * Math.min(1, share * 2.4), "D"));
		effect.mark(
			ring(24, 1.8, share > 0.75 ? "g" : "r", 0.45, 6, share * 0.4),
			ring(17, 1.2, share > 0.75 ? "g" : "f", 0.45, 6, -share * 0.4),
		);
		for (let index = 0; index < 8; index++) {
			if (share > 0.8) break;
			let near = 1 - Math.min(1, share * 1.25);
			let [x, y] = around(index / 8 + share * 0.5, 6 + near * 24, 0.5);
			effect.draw(...piece([x, y - 6 - share * (6 + index * 3)], index, 0.9));
		}
		for (let index = 0; index < 9; index++) {
			let [x, y] = around(index / 9 + 0.05, 20, 0.45);
			effect.mark(
				ball(x, y - open * 26 * scatter(index, 81), 1.4 * open + 0.2, 1.8 * open + 0.2, "f"),
			);
		}
	},
);

/** An armor whose fire goes out: its plates drop and roll away. */
const falls: Animation = animate(
	{ frames: 9, rate: 13, loops: false, width: 76, height: 64, anchor: [38, 48] },
	FORGE,
	(effect, frame) => {
		let share = frame / 8;
		if (frame < 2)
			effect.mark(ball(0, -14, 11 - frame * 3, 14 - frame * 4, frame === 0 ? "h" : "g"));
		for (let index = 0; index < 9; index++) {
			if (share > 0.7 && index % 3 === frame % 3) continue;
			let away = (index / 8 - 0.5) * 54 * Math.min(1, share * 1.3);
			let down = Math.min(1, share * 1.6);
			let start = -8 - 22 * scatter(index, 83);
			let bounce = Math.abs(Math.sin(share * Math.PI * 1.5)) * 8 * (1 - share);
			effect.draw(...piece([away, start * (1 - down) - bounce + scatter(index, 84) * 5], index, 1));
		}
		effect.mark(
			...sparks(10, 26, share, 85).map(
				(shape): Shape =>
					(x, y) =>
						shape(x, y + 12),
			),
		);
	},
);

/** What every spell of the forge shows. */
export const FORGE_ANIMATIONS = {
	"enchanted-edge": { forging, embers },
	"floating-shield": { shield },
	"sword-rain": { sign, flight: dropping, impact: landing, planted },
	"living-armor": { rise, falls },
} as const;
