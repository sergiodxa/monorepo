/**
 * What the spells of protection show: round shields of bronze and of light, the face of Medusa with her hair of
 * snakes, and a warrior who comes out of the marble. War and protection are the two that draw bronze.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, curve, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, puffs, rays, ring, scatter, splinter } from "./effect";

/** The colors of protection: bronze, marble, and the green of the snakes. */
export const PROTECTION: Palette = {
	o: "#24182c",
	w: "#ffffff",
	s: "#ece8ec",
	m: "#b8b0c0",
	M: "#78708c",
	y: "#ffe8a0",
	Y: "#e8b040",
	B: "#985c2c",
	K: "#4c2820",
	v: "#a8dc78",
	V: "#488850",
	h: "#fff0b8a8",
	g: "#f0c05088",
	G: "#b0803c70",
	d: "#f0c85048",
	D: "#f0c85028",
	e: "#b8e09068",
	E: "#80c8603c",
};

/** The keys a round shield is drawn with: its rim, its face from light to shade, and its sign. */
export interface Bronze {
	rim: string;
	face: string;
	sign: string;
	pupil: string;
}

/**
 * A round shield by its middle, with the eyes of an owl on it. `turned` narrows it from the front, at 1, to its
 * edge, at 0.
 */
export function aspis(
	[x, y]: Point,
	size: number,
	turned: number,
	{ face, pupil, rim, sign }: Bronze,
): { body: Shape[]; marks: Shape[] } {
	let wide = size * Math.max(0.3, turned);
	let eye = (side: number): Shape[] => [
		ball(x + side * wide * 0.34, y - size * 0.1, wide * 0.25, size * 0.25, sign),
		ball(x + side * wide * 0.34, y - size * 0.1, wide * 0.1, size * 0.11, pupil),
	];
	let beak = flat(
		[
			[x - wide * 0.13, y + size * 0.1],
			[x + wide * 0.13, y + size * 0.1],
			[x, y + size * 0.48],
		],
		sign,
	);
	return {
		body: [ball(x, y, wide, size, rim), ball(x, y, wide * 0.76, size * 0.76, face)],
		marks:
			turned < 0.55 ? [ball(x, y, wide * 0.3, size * 0.3, sign)] : [...eye(-1), ...eye(1), beak],
	};
}

/** The bronze of a shield that stands, and the light of one that is not there. */
const SOLID: Bronze = { rim: "yYB", face: "YBB", sign: "y", pupil: "K" };
const LIT: Bronze = { rim: "h", face: "d", sign: "h", pupil: "g" };

/** Sparks of bronze that fly from a middle and slow down. */
function sparks(count: number, far: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let out = Math.sqrt(share) * far * (0.6 + scatter(index, series) * 0.4);
		let [x, y] = around((index + scatter(index, series + 1) * 0.7) / count, out, 0.85);
		let size = 1.5 * (1.15 - share);
		return ball(x, y, size, size, index % 3 === 0 ? "w" : "y");
	});
}

/** The barrier as it opens: a shield of light that swells to every side and lets go of its rim. */
const opening = animate(
	{ width: 88, height: 84, anchor: [44, 48], frames: 6, rate: 18, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		let far = 38 * Math.min(1, 0.4 + share * 0.6);
		if (frame < 3) {
			let { body, marks } = aspis([0, -6], 12 + frame * 6, 1, LIT);
			effect.mark(...body, ...marks);
		}
		effect.mark(ring(far, 3.2 - share * 2.2, share > 0.6 ? "g" : "y", 0.94));
		if (share < 0.9) effect.mark(ring(far - 6, 1.6 - share, "g", 0.94, 10, share * 0.1));
		if (frame < 3) effect.mark(...rays(8, 12 + frame * 5, 24 + frame * 5, 1.8, "y", 0.3));
		effect.mark(...sparks(14, 37, share, 111));
	},
);

/** The barrier in front of the character, seen from the front or from one of its edges. */
function standing(turned: number): Animation {
	return animate(
		{ width: 40, height: 40, anchor: [20, 20], frames: 8, rate: 10, loops: true },
		PROTECTION,
		(effect, frame) => {
			let breath = Math.sin((frame / 8) * Math.PI * 2) * 0.5;
			let size = 13 + breath;
			let wide = size * Math.max(0.3, turned);
			let { body, marks } = aspis([0, 0], size, turned, { ...LIT, face: "D" });
			effect.mark(ball(0, 0, wide + 2, size + 2, "D"), ...body, ...marks);
			effect.mark((x, y) => {
				let far = Math.hypot(x / wide, y / size);
				if (far > 1 || far < 0.86) return null;
				let turn = (Math.atan2(y, x) / (Math.PI * 2) + 1 - frame / 8) % 1;
				return turn < 0.18 ? "w" : "y";
			});
		},
	);
}

/** A shield of the wall on its foot, raised by a share of its height. */
function drawStanding(effect: Parameters<Parameters<typeof animate>[2]>[0], up: number): void {
	let lift = (1 - up) * 16;
	let { body, marks } = aspis([0, -11 + lift], 9.6, 1, SOLID);
	let cut =
		(shape: Shape): Shape =>
		(x, y) =>
			y > 1 ? null : shape(x, y);
	effect.mark(ball(0, 0.5, 9.5, 3, "G"));
	effect.draw(...body.map(cut));
	effect.mark(...marks.map(cut));
}

/** One of the shields of the wall, with a light that crosses it now and then. */
const shield = animate(
	{ width: 28, height: 34, anchor: [14, 27], frames: 12, rate: 10, loops: true },
	PROTECTION,
	(effect, frame) => {
		drawStanding(effect, 1);
		if (frame > 4) return;
		let across = -8 + frame * 4;
		effect.mark((x, y) => {
			let isInside = Math.hypot(x, y + 11) < 8.6;
			return isInside && Math.abs(x + (y + 11) * 0.5 - across) < 1.1 ? "h" : null;
		});
	},
);

/** A shield that comes out of the floor. */
const rising = animate(
	{ width: 32, height: 38, anchor: [16, 30], frames: 5, rate: 18, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 5;
		drawStanding(effect, Math.min(1, share * 1.15));
		effect.mark(...puffs(6, 5 + share * 8, 3.4 * (1.15 - share), "sm", share));
	},
);

/** A shield that goes back into it. */
const sinking = animate(
	{ width: 28, height: 34, anchor: [14, 27], frames: 5, rate: 15, loops: false },
	PROTECTION,
	(effect, frame) => drawStanding(effect, 1 - (frame + 1) / 6),
);

/** What a shield does as something hits it. */
const struck = animate(
	{ width: 44, height: 44, anchor: [22, 22], frames: 5, rate: 20, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 5;
		if (frame < 2) effect.mark(...rays(8, 2, 16 - frame * 3, 2, "w", 0.35));
		effect.mark(ring(6 + share * 13, 2.4 - share * 1.8, share > 0.6 ? "g" : "y", 0.94));
		effect.mark(...sparks(9, 19, share, 113));
	},
);

/** A snake of the hair of Medusa: how it leaves her head, and the head it ends in. */
function snake(turn: number, sway: number, size: number): { body: Shape[]; marks: Shape[] } {
	let from = around(turn, 9 * size);
	let across: Point = [-Math.sin(turn * Math.PI * 2), Math.cos(turn * Math.PI * 2)];
	let bend = (far: number, side: number): Point => {
		let [x, y] = around(turn, far * size);
		return [x + across[0] * side * size, y + across[1] * side * size];
	};
	let tip = bend(22, sway * 2.4);
	return {
		body: [
			limb(
				curve([from, bend(14, -sway * 3), bend(18, sway * 3), tip]),
				2.1 * size,
				1.4 * size,
				"vV",
			),
			ball(tip[0], tip[1], 2.4 * size, 2 * size, "vV"),
		],
		marks: [ball(tip[0], tip[1] - 0.4, 0.6 * size, 0.6 * size, "K")],
	};
}

/** The face of Medusa over the way she looks, whose eyes open and light up what is ahead. */
const face = animate(
	{ width: 72, height: 68, anchor: [36, 36], frames: 10, rate: 13, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 10;
		if (share > 0.85) {
			effect.mark(...sparks(12, 26, share, 115), ring(24, 1, "e"));
			return;
		}
		let size = 0.7 + Math.min(1, share * 2.4) * 0.5;
		let isOpen = share > 0.25;
		if (isOpen) effect.mark(...rays(10, 14, 33, 2.4, "e", share * 0.2), ball(0, 0, 27, 26, "E"));
		for (let index = 0; index < 9; index++) {
			let turn = 0.5 + ((index + 0.5) / 9) * 0.5 + (index - 4) * 0.02;
			let hair = snake(turn, Math.sin(share * 14 + index * 1.7), size);
			effect.draw(...hair.body);
			effect.mark(...hair.marks);
		}
		effect.draw(
			ball(0, 1 * size, 9.6 * size, 11 * size, "smM"),
			flat(
				[
					[-6 * size, 7 * size],
					[6 * size, 7 * size],
					[0, 14.5 * size],
				],
				"m",
			),
		);
		for (let side of [-1, 1]) {
			let at: Point = [side * 4.2 * size, 0];
			effect.mark(
				limb(
					[
						[side * 1.6 * size, -2.4 * size],
						[side * 7.4 * size, -5 * size],
					],
					1 * size,
					0.6 * size,
					"V",
				),
			);
			if (!isOpen) {
				effect.mark(
					limb(
						[
							[at[0] - 2.4, 0],
							[at[0] + 2.4, 0],
						],
						0.7,
						0.7,
						"K",
					),
				);
				continue;
			}
			effect.mark(
				ball(...at, 3.2 * size, 2.5 * size, "v"),
				ball(...at, 1.7 * size, 1.7 * size, "w"),
			);
			effect.mark(ball(...at, 0.7 * size, 1.8 * size, "K"));
		}
		effect.mark(
			limb(
				[
					[0, 1.6 * size],
					[-0.6 * size, 4.6 * size],
				],
				0.6 * size,
				0.6 * size,
				"M",
			),
			ball(0, 8.4 * size, 3.4 * size, 1.6 * size, "K"),
			limb(
				[
					[-2.4 * size, 7.5 * size],
					[2.4 * size, 7.5 * size],
				],
				0.6 * size,
				0.6 * size,
				"w",
			),
		);
	},
);

/** A place the gaze passes over: the light of the eyes on the floor, and the stone that climbs in it. */
const stared = animate(
	{ width: 84, height: 84, anchor: [42, 44], frames: 9, rate: 14, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 9;
		let far = 38 * Math.min(1, 0.45 + share * 0.8);
		let isFading = share > 0.65;
		if (share < 0.85) effect.mark(ball(0, 0, far, far * 0.94, isFading ? "E" : "e"));
		effect.mark(ring(far, 2.4 - share * 1.4, isFading ? "e" : "v", 0.94, 9, share * 0.08));
		for (let index = 0; index < 13; index++) {
			let [x, y] = around(scatter(index, 117), far * Math.sqrt(scatter(index, 118)) * 0.86, 0.94);
			let tall = 6.5 * Math.sin(Math.min(1, share * 1.1) * Math.PI) * (0.6 + scatter(index, 119));
			if (tall < 1) continue;
			effect.draw(...splinter([x, y - tall * 0.5], -0.25, tall, 1.9, "s", "M"));
		}
	},
);

/** Somebody of marble who comes: a block that rises from the floor, cracks and lets them out. */
const rise: Animation = animate(
	{ width: 76, height: 78, anchor: [38, 62], frames: 9, rate: 12, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(
			ball(0, 0, 23 * Math.min(1, share * 2.4) + 1, 10 * Math.min(1, share * 2.4) + 0.5, "d"),
		);
		effect.mark(ring(25, 1.8, share > 0.75 ? "G" : "y", 0.45, 8, share * 0.3));
		if (share < 0.7) {
			let tall = 38 * Math.min(1, 0.15 + share * 2);
			let wide = 11;
			effect.draw(
				flat(
					[
						[-wide, 1],
						[-wide, -tall],
						[2, -tall - 3],
						[2, 4],
					],
					"s",
				),
				flat(
					[
						[2, 4],
						[2, -tall - 3],
						[wide, -tall],
						[wide, 1],
					],
					"m",
				),
			);
			if (share > 0.35) {
				effect.mark(
					limb(
						[
							[-3, -tall - 1],
							[-5, -tall * 0.7],
							[0, -tall * 0.5],
							[-4, -tall * 0.2],
						],
						0.7,
						0.7,
						"M",
					),
					limb(
						[
							[0, -tall * 0.5],
							[6, -tall * 0.4],
							[9, -tall * 0.6],
						],
						0.6,
						0.6,
						"M",
					),
				);
			}
			effect.mark(...puffs(8, 14 + share * 8, 4 * (1 - share), "sm", share));
			return;
		}
		let out = (share - 0.6) / 0.4;
		for (let index = 0; index < 12; index++) {
			let [x, y] = around(index / 12 + 0.03, 10 + out * 20, 0.6);
			let high = 18 * scatter(index, 121) + 14 * Math.sin(out * Math.PI);
			effect.draw(
				...splinter([x, y - high], scatter(index, 122) + out, 4.6 * (1.3 - out), 2, "s", "m"),
			);
		}
	},
);

/** Somebody of marble who falls: pieces of a statue that drop, and their dust. */
const falls: Animation = animate(
	{ width: 76, height: 72, anchor: [38, 56], frames: 9, rate: 13, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = frame / 8;
		if (share < 0.9) effect.mark(...puffs(9, 6 + share * 18, 5 * (1 - share), "sm", share));
		for (let index = 0; index < 13; index++) {
			if (share > 0.7 && index % 3 === frame % 3) continue;
			let away = (scatter(index, 123) - 0.5) * 54 * Math.min(1, share * 1.6);
			let from = 4 + scatter(index, 124) * 30;
			let drop =
				Math.min(from, share * share * 90) - Math.sin(Math.min(1, share * 2) * Math.PI) * 6;
			let long = 2.4 + scatter(index, 125) * 3.4;
			effect.draw(
				...splinter([away, -from + drop], scatter(index, 126) + share * 0.6, long, 2.2, "s", "M"),
			);
		}
	},
);

/** What every spell of protection shows. */
export const PROTECTION_ANIMATIONS = {
	barrier: { impact: opening, front: standing(1), edge: standing(0.42) },
	"shield-wall": { rise: rising, shield, ends: sinking, impact: struck },
	"medusa-gaze": { impact: stared, face },
	"marble-warrior": { rise, falls },
} as const;
