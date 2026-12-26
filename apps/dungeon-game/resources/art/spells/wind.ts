/**
 * The spells of the wind: a blade that flies, the funnel of a whirlwind with what it drags, and the
 * hurricane that turns around the character, open in its middle, with the gales that leave it, and the being that
 * gathers foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../creatures/figure";

import { ball, curve, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, patch, ring, scatter, WIND } from "./effect";

/** A turn brought back between 0 and 1. */
function wrap(turn: number): number {
	return ((turn % 1) + 1) % 1;
}

/** The same shape with its middle somewhere else. */
function moved(shape: Shape, across: number, down: number): Shape {
	return (x, y) => shape(x - across, y - down);
}

/** Arms of wind that close on the middle as they turn, thinner the further in they go. */
function swirl(
	radius: number,
	{ arms, from, spin, twist }: { arms: number; from: number; spin: number; twist: number },
): Shape {
	return (x, y) => {
		let share = Math.hypot(x, y) / radius;
		if (share > 1 || share < from) return null;
		let phase = wrap((Math.atan2(y, x) / (Math.PI * 2)) * arms - spin + twist * share);
		let wide = 0.1 + share * 0.14;
		if (phase > wide) return null;
		if (phase < wide * 0.3) return "w";
		return phase < wide * 0.65 ? "i" : "h";
	};
}

/** Leaves and dust carried around, each at its own distance. */
function carried(radius: number, count: number, spin: number, from = 0.3): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let far = radius * (from + scatter(index, 31) * (0.92 - from));
		let [x, y] = around(scatter(index, 32) + spin, far);
		let size = 0.6 + scatter(index, 33) * 0.7;
		return ball(x, y - scatter(index, 34) * 5, size * 1.4, size, index % 3 === 0 ? "J" : "j");
	});
}

/** A funnel that stands on its foot, its rings turning one over another. */
function funnel(tall: number, wide: number, spin: number): Shape[] {
	let levels = Math.round(tall / 3.4);
	return Array.from({ length: levels }, (_, level) => {
		let share = level / (levels - 1);
		let half = 2.4 + wide * share ** 1.3;
		let sway = Math.sin((share * 1.4 + spin) * Math.PI * 2) * 1.8 * share;
		let up = -level * 3.4;
		return [
			moved(ring(half, half, "g", 0.36), sway, up),
			moved(ring(half, 1.7, "j", 0.36, 2, spin + level * 0.17), sway, up),
			moved(ring(half, 0.9, "w", 0.36, 2, spin + level * 0.17 + 0.08), sway, up),
		];
	}).flat();
}

/** A blade that flies to the right, bent like a new moon, with the air it opens behind it. */
const flight = animate(
	{ width: 34, height: 28, anchor: [22, 14], frames: 4, rate: 16, loops: true },
	WIND,
	(effect, frame) => {
		let wave = [0, 1, 0, -1][frame]!;
		effect.mark(
			limb(
				curve([
					[-1, -8],
					[-9, -7 + wave],
					[-19, -5 - wave],
				]),
				1,
				0.3,
				"h",
			),
			limb(
				curve([
					[-1, 8],
					[-9, 7 - wave],
					[-19, 5 + wave],
				]),
				1,
				0.3,
				"h",
			),
			limb(
				[
					[0, wave],
					[-15 - (frame % 2) * 3, wave * 0.5],
				],
				1.3,
				0.3,
				"g",
			),
		);
		/** A moon as thick as asked, by the point its two horns reach. */
		let moon = (front: number, back: number, tall: number, key: string): Shape =>
			flat(
				[
					...curve([
						[-5, -tall],
						[front * 0.75, -tall * 0.55],
						[front, 0],
						[front * 0.75, tall * 0.55],
						[-5, tall],
					]),
					...curve([
						[-5, tall],
						[back, tall * 0.45],
						[back + 1.2, 0],
						[back, -tall * 0.45],
						[-5, -tall],
					]),
				],
				key,
			);
		effect.draw(moon(9, 0, 12, "j"));
		effect.mark(moon(8.4, 2.4, 10.4, "i"), moon(8.2, 5, 8.4, "w"));
	},
);

/** The blade as it breaks: curls that open and thin out. */
const impact = animate(
	{ width: 36, height: 36, anchor: [18, 18], frames: 5, rate: 18, loops: false },
	WIND,
	(effect, frame) => {
		let share = frame / 4;
		if (frame === 0) effect.draw(ball(0, 0, 6, 6, "ij"));
		for (let index = 0; index < 5; index++) {
			let turn = index / 5 + share * 0.22;
			let far = 5 + share * 10;
			let curl = curve([
				around(turn - 0.13, far * 0.7),
				around(turn, far),
				around(turn + 0.12, far * 1.02),
			]);
			if (share < 0.7) effect.draw(limb(curl, 1.7 - share, 0.5, "j"));
			effect.mark(limb(curl, 1.2 - share * 0.8, 0.3, share > 0.7 ? "h" : "w"));
		}
	},
);

/** A whirlwind over the place it drags foes to. Half of a turn brings its two arms back to the first frame. */
function whirl(radius: number): Animation {
	let size = radius * 2 + 8;
	let frames = 6;
	return animate(
		{
			width: size,
			height: size + 8,
			anchor: [size / 2, size / 2 + 8],
			frames,
			rate: 14,
			loops: true,
		},
		WIND,
		(effect, frame) => {
			let spin = frame / frames;
			effect.mark(patch(radius, "D", "d"));
			effect.mark(swirl(radius * 0.97, { arms: 3, from: 0.2, spin, twist: 1.7 }));
			effect.mark(...carried(radius, Math.round(radius * 0.4), spin));
			effect.mark(ball(0, 1, 7, 3, "G"), ...funnel(radius * 0.8, radius * 0.24, spin));
		},
	);
}

/** The hurricane: walls of wind around a calm middle, where whoever cast it can be seen. */
const around46 = animate(
	{ width: 104, height: 104, anchor: [52, 52], frames: 6, rate: 16, loops: true },
	WIND,
	(effect, frame) => {
		let spin = frame / 6;
		effect.mark(ring(46, 17, "D"));
		effect.mark(swirl(46, { arms: 4, from: 0.56, spin, twist: 1.1 }));
		effect.mark(ring(46, 1.2, "h", 1, 8, spin / 8), ring(30, 0.8, "g", 1, 4, spin / 4));
		effect.mark(...carried(46, 22, spin, 0.68));
	},
);

/** A gale: a funnel that goes after somebody on its own. */
const gale = animate(
	{ width: 56, height: 72, anchor: [28, 46], frames: 6, rate: 16, loops: true },
	WIND,
	(effect, frame) => {
		let spin = frame / 6;
		effect.mark(patch(24, "D", "d"));
		effect.mark(swirl(23, { arms: 2, from: 0.3, spin, twist: 1 }));
		effect.mark(...carried(24, 7, spin));
		effect.mark(ball(0, 1, 6, 2.6, "G"), ...funnel(40, 12, spin));
	},
);

/** The blade of wind: it flies, and it breaks into curls. */
const gust = { flight, impact };

/** The whirlwind, at the size it starts with and at the one it grows to. */
const whirlwind = { area: whirl(42), wide: whirl(58) };

/** The hurricane around the character, and each of the gales that leave it. */
const hurricane = { area: around46, gale };

/** A funnel comes down to the floor, opens and lets go of whoever it carried. */
const alights = animate(
	{ width: 64, height: 76, anchor: [32, 60], frames: 9, rate: 14, loops: false },
	WIND,
	(effect, frame) => {
		let share = frame / 8;
		let tall = 52 * Math.sin(Math.min(1, 0.25 + share * 0.8) * Math.PI);
		effect.mark(patch(6 + share * 8, "D", "d"));
		effect.mark(ring(8 + share * 20, 1.8 - share, share > 0.6 ? "h" : "j", 0.45, 5, share));
		effect.mark(...carried(26, 9, share * 1.5));
		if (tall > 7) effect.mark(...funnel(tall, 9 + share * 9, share * 1.5));
	},
);

/** The wind a being of air drags foes in with: arms that close on it. */
const gathering = animate(
	{ width: 136, height: 136, anchor: [68, 68], frames: 6, rate: 16, loops: true },
	WIND,
	(effect, frame) => {
		let spin = frame / 6;
		effect.mark(swirl(64, { arms: 5, from: 0.3, spin, twist: 1.3 }));
		effect.mark(...carried(62, 18, spin));
	},
);

/** A gust that opens from the middle to all sides. */
function gale360(radius: number, frames: number): Animation {
	let size = radius * 2 + 12;
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate: 18, loops: false },
		WIND,
		(effect, frame) => {
			let share = (frame + 1) / frames;
			let far = radius * (0.3 + share * 0.7);
			effect.mark(ring(far, 5 * (1 - share) + 1, share > 0.7 ? "h" : "i"));
			for (let index = 0; index < 9; index++) {
				let turn = index / 9 + share * 0.2;
				let curl = curve([
					around(turn - 0.09, far * 0.62),
					around(turn, far * 0.88),
					around(turn + 0.08, far * 0.9),
				]);
				if (share < 0.7) effect.draw(limb(curl, 2.2 - share, 0.5, "j"));
				effect.mark(limb(curl, 1.4 - share * 0.8, 0.3, share > 0.7 ? "h" : "w"));
			}
			effect.mark(...carried(far, 8, share, 0.6));
		},
	);
}

/** The being of air: it comes down in a funnel, gathers foes, blows them away and scatters. */
const airElemental = {
	rise: alights,
	aura: gathering,
	impact,
	slam: gale360(44, 6),
	falls: gale360(24, 6),
};

/** What every spell of wind shows. */
export const WIND_ANIMATIONS = {
	gust,
	whirlwind,
	hurricane,
	"air-elemental": airElemental,
} as const;
