/**
 * The spells of light: a ray, the circle of a sanctuary with what rises from it, and the burst that
 * heals, with the sign of a wound that closes, and the being that comes down in a column of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, LIGHT, rays, ring, scatter } from "./effect";

/** A star with four points, longer up and down. */
function star([x, y]: Point, size: number, key: string): Shape[] {
	let thin = size * 0.24;
	return [
		flat(
			[
				[x, y - size],
				[x + thin, y],
				[x, y + size],
				[x - thin, y],
			],
			key,
		),
		flat(
			[
				[x - size * 0.72, y],
				[x, y - thin],
				[x + size * 0.72, y],
				[x, y + thin],
			],
			key,
		),
	];
}

/** Motes that rise, one after another, from anywhere in a circle; each one starts over when it goes out. */
function motes(radius: number, count: number, time: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let life = (time + scatter(index, 51)) % 1;
		let [x, y] = around(index * 0.382, radius * Math.sqrt((index + 0.5) / count) * 0.9);
		let size = 1.3 * Math.sin(life * Math.PI);
		let at: Point = [x, y - life * 13];
		if (size < 0.5) return [];
		return index % 4 === 0 ? star(at, size * 2.2, "y") : [ball(...at, size * 0.8, size * 0.8, "Y")];
	}).flat();
}

/** A ray that flies to the right, by its head. */
const flight = animate(
	{ width: 48, height: 14, anchor: [36, 7], frames: 3, rate: 20, loops: true },
	LIGHT,
	(effect, frame) => {
		let wide = [2.7, 3.2, 2.9][frame]!;
		effect.mark(
			limb(
				[
					[4, 0],
					[-35, 0],
				],
				wide + 1.6,
				0.6,
				"g",
			),
		);
		effect.draw(
			limb(
				[
					[6, 0],
					[-26, 0],
				],
				wide,
				0.5,
				"Y",
			),
		);
		effect.mark(
			limb(
				[
					[6, 0],
					[-20, 0],
				],
				wide * 0.55,
				0.4,
				"w",
			),
			...star([4, 0], frame === 1 ? 6.4 : 5, "w"),
			ball(-14 - frame * 5, frame % 2 === 0 ? -3.6 : 3.6, 0.7, 0.7, "y"),
			ball(-24 + frame * 4, frame % 2 === 0 ? 3.2 : -3.2, 0.6, 0.6, "Y"),
		);
	},
);

/** A flash where the ray lands. */
const impact = animate(
	{ width: 36, height: 36, anchor: [18, 18], frames: 5, rate: 20, loops: false },
	LIGHT,
	(effect, frame) => {
		let share = frame / 4;
		effect.mark(
			ball(0, 0, 13 * (1 - share * 0.5), 13 * (1 - share * 0.5), share < 0.6 ? "g" : "d"),
		);
		if (frame < 3) effect.draw(...star([0, 0], 15 - frame * 3, "Y"));
		effect.mark(...star([0, 0], 12 - frame * 2.2, "w"));
		for (let index = 0; index < 8; index++) {
			let at = around((index + 0.5) / 8, 5 + share * 11);
			effect.mark(ball(...at, 1.2 - share * 0.6, 1.2 - share * 0.6, share > 0.6 ? "a" : "Y"));
		}
	},
);

/** The signs of the circle: a sun with straight and thin rays between two rings. */
function drawSeal(radius: number, turn: number): Shape[] {
	let inner = radius * 0.62;
	let points = Array.from({ length: 12 }, (_, index) => {
		let middle = index / 12 + turn;
		let isLong = index % 2 === 0;
		return flat(
			[
				around(middle - 0.028, inner),
				around(middle, isLong ? radius * 0.86 : radius * 0.76),
				around(middle + 0.028, inner),
			],
			isLong ? "Y" : "h",
		);
	});
	return [
		ring(radius, 1.7, "y"),
		ring(radius - 3.2, 0.8, "Y", 1, 24, turn),
		ring(inner, 1.1, "y"),
		...points,
	];
}

/** A lit circle on the floor, that breathes and lets motes of light go up. */
function lit(radius: number): Animation {
	let size = radius * 2 + 8;
	let frames = 8;
	return animate(
		{
			width: size,
			height: size + 12,
			anchor: [size / 2, size / 2 + 12],
			frames,
			rate: 8,
			loops: true,
		},
		LIGHT,
		(effect, frame) => {
			let time = frame / frames;
			let breath = Math.sin(time * Math.PI * 2) * 0.05;
			effect.mark(ball(0, 0, radius, radius, "D"));
			effect.mark(ball(0, 0, radius * (0.55 + breath), radius * (0.55 + breath), "d"));
			effect.mark(...drawSeal(radius, time / 12));
			effect.mark(...motes(radius, Math.round(radius * 0.5), time));
		},
	);
}

/** A burst of light that opens to where it hurts, and goes out from its middle so whoever is there shows. */
function dawn(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 12);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		LIGHT,
		(effect, frame) => {
			let share = frame / (frames - 1);
			if (frame === 0) {
				effect.mark(
					ball(0, 0, radius * 0.6, radius * 0.6, "g"),
					...rays(12, 0, radius * 0.8, radius * 0.07, "y"),
					ball(0, 0, radius * 0.3, radius * 0.3, "w"),
				);
				return;
			}
			let opened = radius * (0.5 + Math.sqrt(share) * 0.5);
			let wide = radius * 0.34 * (1 - share) + 1.4;
			effect.mark(
				ball(0, 0, opened, opened, share < 0.5 ? "G" : "D"),
				...rays(16, opened * 0.4, opened, 2.2 * (1 - share) + 0.6, "h", share * 0.6),
				ring(opened, wide, share < 0.5 ? "h" : "g"),
				ring(opened, wide * 0.4 + 0.6, "Y"),
				ring(opened, wide * 0.16 + 0.6, share < 0.75 ? "w" : "y"),
			);
			for (let index = 0; index < 14; index++) {
				let at = around(index / 14 + 0.02, opened * (0.55 + scatter(index, 52) * 0.35));
				effect.mark(...star(at, 3.4 * (1.1 - share) * (0.6 + scatter(index, 53) * 0.6), "y"));
			}
		},
	);
}

/** Light that goes up around whoever has just been healed. */
const mended = animate(
	{ width: 40, height: 52, anchor: [20, 40], frames: 8, rate: 12, loops: false },
	LIGHT,
	(effect, frame) => {
		let share = frame / 7;
		effect.mark(ring(12 + share * 5, 1.6 - share, "y", 0.45));
		for (let index = 0; index < 7; index++) {
			let life = share * 1.35 - index * 0.05;
			if (life <= 0 || life >= 1) continue;
			let x = Math.cos(index * 2.4) * 12;
			let y = Math.sin(index * 2.4) * 4 - life * 28;
			let size = 2.6 * Math.sin(life * Math.PI) + 0.5;
			if (index % 2 === 0) {
				let [long, thick] = [size * 1.25, size * 0.42];
				effect.draw(
					ball(x, y, thick, thick, "w"),
					limb(
						[
							[x - long, y],
							[x + long, y],
						],
						thick,
						thick,
						"w",
					),
					limb(
						[
							[x, y - long],
							[x, y + long],
						],
						thick,
						thick,
						"w",
					),
				);
			} else effect.mark(...star([x, y], size * 1.3, "Y"));
		}
	},
);

/** The ray: it flies, and it flashes where it lands. */
const rayOfLight = { flight, impact };

/** The circle of the sanctuary, at the size it starts with and at the one it grows to. */
const sanctuary = { area: lit(46), wide: lit(60) };

/** The light that heals: how it opens, at its two sizes, and the sign of a wound it closed. */
const healing = { impact: dawn(50, 7, 14), explosion: dawn(68, 7, 14), mended };

/** A column of light comes down, narrow at first, and leaves whoever stands in it. */
const descent = animate(
	{ width: 64, height: 104, anchor: [32, 88], frames: 9, rate: 13, loops: false },
	LIGHT,
	(effect, frame) => {
		let share = frame / 8;
		let wide = 13 * Math.sin(Math.min(1, share * 0.9 + 0.12) * Math.PI);
		effect.mark(
			limb(
				[
					[0, -84],
					[0, 0],
				],
				wide * 0.7 + 1,
				wide + 1,
				"D",
			),
			limb(
				[
					[0, -84],
					[0, 0],
				],
				wide * 0.4 + 0.6,
				wide * 0.6 + 0.6,
				"g",
			),
			ring(8 + share * 18, 1.8 - share * 1.2, share > 0.7 ? "h" : "Y", 0.45),
			ring(4 + share * 12, 1, "y", 0.45, 8, share),
		);
		if (share < 0.7)
			effect.mark(
				limb(
					[
						[0, -84],
						[0, 0],
					],
					0.8,
					wide * 0.24 + 0.4,
					"w",
				),
			);
		for (let index = 0; index < 7; index++) {
			let [x, y] = around(index / 7 + 0.05, 8 + scatter(index, 60) * 12, 0.4);
			let life = (share * 1.4 + scatter(index, 61)) % 1;
			effect.mark(...star([x, y - life * 34], 3.4 * Math.sin(life * Math.PI), "w"));
		}
	},
);

/** The being of light: a column brings it, its flash fills the room around it, and it goes out as a star. */
const lightElemental = { rise: descent, impact, flash: dawn(58, 7, 16), falls: dawn(22, 6, 14) };

/** What every spell of light shows. */
export const LIGHT_ANIMATIONS = {
	"ray-of-light": rayOfLight,
	sanctuary,
	healing,
	"light-elemental": lightElemental,
} as const;
