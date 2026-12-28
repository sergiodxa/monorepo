/**
 * What the spells of sound look like: rings of turquoise with a golden edge that spread, come back off the walls
 * and tremble over the floor, and what the llama of the night sky leaves with its hooves and its spit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, flat, limb } from "../creatures/figure";

import { animate, around, puffs, rays, ring, scatter } from "./effect";

/** The colors of sound: the turquoise of a ring in the air, gold at its edge, and the night the llama comes from. */
export const SOUND: Palette = {
	o: "#0c2440",
	w: "#ffffff",
	i: "#b8fff4",
	t: "#38d8d0",
	T: "#1884a0",
	y: "#ffe07c",
	Y: "#e8a02c",
	n: "#4858b8",
	N: "#242c74",
	h: "#c8fff890",
	g: "#48dcd470",
	G: "#2090b058",
	d: "#30b0c848",
	D: "#30b0c828",
};

/** The same shape somewhere else. */
function moved(shape: Shape, across: number, down: number): Shape {
	return (x, y) => shape(x - across, y - down);
}

/** An arc that travels to the right, as a slice of a ring, thinner to its ends. */
function wave(ahead: number, tall: number, width: number, key: string): Shape {
	return (x, y) => {
		if (Math.abs(y) > tall) return null;
		let share = y / tall;
		let edge = ahead - share * share * tall * 0.62;
		let thick = width * (1 - share * share * 0.75);
		return x <= edge && x >= edge - thick ? key : null;
	};
}

/** A star with four points. */
function sparkle([x, y]: Point, size: number, key: string): Shape {
	return flat(
		Array.from({ length: 8 }, (_, index): Point => {
			let [across, down] = around(index / 8, index % 2 === 0 ? size : size * 0.32);
			return [x + across, y + down];
		}),
		key,
	);
}

/** The wave that crosses the room: three arcs, one behind the other. */
const flight = animate(
	{ width: 40, height: 32, anchor: [26, 16], frames: 4, rate: 14, loops: true },
	SOUND,
	(effect, frame) => {
		let beat = (frame % 2) * 0.8;
		effect.mark(wave(-9 - beat, 5, 1.6, "g"), wave(-3 - beat, 8, 2.2, "h"));
		effect.draw(wave(7, 12.5 + beat, 4.4, "t"));
		effect.mark(wave(6.6, 11.4 + beat, 1.5, "w"), wave(3.6, 9.6 + beat, 1, "y"));
	},
);

/** A ring that opens where a wave meets somebody or a wall, with the notes it knocks out. */
const impact = animate(
	{ width: 52, height: 52, anchor: [26, 26], frames: 6, rate: 18, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 5;
		effect.mark(
			ring(5 + share * 18, 3 - share * 2, share > 0.6 ? "g" : "t"),
			ring(2 + share * 12, 2 - share * 1.2, share > 0.6 ? "G" : "y"),
		);
		if (frame < 2) effect.mark(ball(0, 0, 5 - frame * 1.6, 5 - frame * 1.6, "wi"));
		for (let index = 0; index < 4; index++) {
			let [x, y] = around(index / 4 + 0.125, 8 + share * 12);
			effect.mark(sparkle([x, y], 2.8 * (1.1 - share), index % 2 === 0 ? "y" : "w"));
		}
	},
);

/** A burst of sound for a distance: thick rings one inside the other, and the dust they lift. */
function blast(radius: number) {
	let size = radius * 2 + 12;
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 18, loops: false },
		SOUND,
		(effect, frame) => {
			let share = Math.min(1, (frame + 1) / 5);
			let fades = Math.max(0, frame - 4) / 3;
			let far = radius * (0.3 + share * 0.7);
			if (frame < 5) effect.mark(ball(0, 0, far * 0.96, far * 0.96, frame < 2 ? "h" : "D"));
			effect.mark(
				...puffs(
					18,
					far * 0.94,
					radius * 0.1 * (1.1 - fades * 0.8),
					fades > 0.3 ? "gG" : "hg",
					share,
				),
				ring(far, 4.4 * (1 - fades * 0.8), fades > 0.5 ? "g" : "t"),
				ring(far - 1.2, 1.6 * (1 - fades * 0.6), fades > 0.5 ? "h" : "w"),
				ring(far * 0.72, 3 * (1 - fades * 0.8), fades > 0.3 ? "g" : "y"),
				ring(far * 0.44, 2.4 * (1 - fades * 0.8), fades > 0.3 ? "G" : "t"),
			);
			if (frame < 5)
				effect.mark(...rays(14, far * 0.5, far * 0.88, 1.8, frame < 3 ? "w" : "i", share * 0.4));
			if (frame < 2) effect.mark(ball(0, 0, 10 - frame * 4, 10 - frame * 4, "wi"));
		},
	);
}

/** The floor that trembles before a boom. */
const sign = animate(
	{ width: 72, height: 72, anchor: [36, 36], frames: 4, rate: 20, loops: true },
	SOUND,
	(effect, frame) => {
		effect.mark(
			ring(32 - frame * 6, 1.8, "g", 1, 12, frame * 0.02),
			ring(14 - frame * 2, 1.4, "h"),
		);
	},
);

/** A place that resonates for a distance: rings that breathe over the floor inside a broken edge of gold. */
function humming(radius: number) {
	let size = radius * 2 + 8;
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 12, rate: 12, loops: true },
		SOUND,
		(effect, frame) => {
			let share = frame / 12;
			effect.mark(ball(0, 0, radius, radius, "D"));
			for (let index = 0; index < 3; index++) {
				let along = (share + index / 3) % 1;
				effect.mark(ring(8 + along * (radius - 12), 2.2 - along, along > 0.7 ? "G" : "g"));
			}
			effect.mark(
				ring(radius, 2, "t", 1, 24, share / 24),
				ring(radius - 3.4, 1, "y", 1, 12, -share / 12),
			);
			for (let index = 0; index < 6; index++) {
				let [x, y] = around(index / 6 + share / 6, radius - 1);
				let shines = 0.5 + 0.5 * Math.sin((share + index / 6) * Math.PI * 2);
				effect.mark(sparkle([x, y], 2 + shines * 1.6, "w"));
			}
		},
	);
}

/** Two bells of light that shake over somebody a ring has reached. */
const rung = animate(
	{ width: 40, height: 44, anchor: [20, 32], frames: 5, rate: 18, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 4;
		for (let side of [-1, 1]) {
			let arc = (far: number, width: number, key: string): Shape =>
				moved(
					(x, y) => wave(0, 8 - share * 2, width, key)(x * side, y),
					side * (far + share * 7),
					-10,
				);
			effect.mark(arc(9, 2.6 - share * 1.8, share > 0.7 ? "g" : "t"), arc(5, 1.4, "y"));
		}
		if (frame < 2) effect.mark(sparkle([0, -22], 4 - frame, "w"));
	},
);

/** The ring a hoof opens on the floor. */
const hoof = animate(
	{ width: 64, height: 64, anchor: [32, 32], frames: 6, rate: 16, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 5;
		let far = 8 + share * 20;
		effect.mark(
			ring(far, 2.6 - share * 1.6, share > 0.7 ? "g" : "t"),
			ring(far * 0.6, 1.6 - share, share > 0.6 ? "G" : "h"),
		);
		for (let index = 0; index < 5; index++) {
			let [x, y] = around(index / 5 + 0.05, far);
			effect.mark(sparkle([x, y], 2.6 * (1.2 - share), index % 2 === 0 ? "w" : "y"));
		}
	},
);

/** A blob of spit full of stars, with the drops it leaves behind. */
const spit = animate(
	{ width: 32, height: 20, anchor: [20, 10], frames: 4, rate: 14, loops: true },
	SOUND,
	(effect, frame) => {
		let wobble = [0, 0.7, 0, -0.7][frame]!;
		effect.draw(
			ball(-7, wobble, 2.4, 2.2, "ntN"),
			ball(-12, -wobble, 1.5, 1.4, "nN"),
			ball(0, 0, 5.4 + wobble * 0.6, 4.8 - wobble * 0.6, "tnN"),
		);
		effect.mark(
			ball(1.6, -1.8, 1.6, 1.2, "w"),
			sparkle([-2 + wobble, 1.2], 1.9, "y"),
			ball(2.6, 1.8, 0.6, 0.6, "i"),
		);
	},
);

/** The spit that splashes. */
const splash = animate(
	{ width: 40, height: 40, anchor: [20, 20], frames: 5, rate: 18, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 4;
		if (frame < 3) effect.draw(...puffs(6, 3 + share * 8, 3.6 - share * 2.4, "tnN", 0.2));
		for (let index = 0; index < 7; index++) {
			let [x, y] = around(index / 7, 7 + share * 10);
			effect.mark(
				sparkle([x, y + share * share * 5], 2.6 * (1.3 - share), index % 2 === 0 ? "y" : "w"),
			);
		}
	},
);

/** The stars of a llama, where its shape will be. */
const STARS: ReadonlyArray<Point> = [
	[-9, -11],
	[-9, -3],
	[-4, -14],
	[3, -13],
	[5, -4],
	[8, -19],
	[9, -27],
	[14, -25],
	[8, -33],
];

/** Lines of light join the stars of a llama over the floor, before it steps out of them. */
const rise = animate(
	{ width: 72, height: 76, anchor: [34, 60], frames: 10, rate: 13, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 9;
		effect.mark(ring(8 + share * 18, 1.8, share > 0.8 ? "g" : "t", 0.45));
		effect.mark(ball(0, 0, 20 * Math.min(1, share * 2), 9 * Math.min(1, share * 2), "G"));
		let shown = Math.ceil(Math.min(1, share * 1.6) * STARS.length);
		let gone = Math.max(0, share - 0.7) / 0.3;
		for (let index = 0; index < shown; index++) {
			let at = STARS[index]!;
			let next = STARS[index + 1];
			if (next !== undefined && index + 1 < shown && gone < 0.6)
				effect.mark(limb([at, next], 0.7, 0.7, "h"));
			let size = 3.6 * (1 - gone * 0.8) * (0.8 + scatter(index, frame) * 0.4);
			effect.mark(sparkle(at, size, index % 3 === 0 ? "y" : "w"));
		}
	},
);

/** The stars of a llama that go back up. */
const falls = animate(
	{ width: 72, height: 96, anchor: [34, 78], frames: 9, rate: 13, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(...puffs(7, 8 + share * 12, 3.6 * (1.1 - share), "gG", 0.2));
		for (let [index, [x, y]] of STARS.entries()) {
			let climb = share * share * (26 + scatter(index, 5) * 18);
			let at: Point = [x * (1 + share * 0.4), y - climb];
			effect.mark(
				limb([at, [at[0], at[1] + climb * 0.4]], 0.7, 0.2, "h"),
				sparkle(at, 3.4 * (1.15 - share), index % 3 === 0 ? "y" : "w"),
			);
		}
	},
);

/** What every spell of sound shows. */
export const SOUND_ANIMATIONS = {
	"echo-wave": { flight, impact },
	boom: { sign, impact: blast(46), wide: blast(62) },
	resonance: { area: humming(62), wide: humming(82), impact: rung, explosion: blast(82) },
	"celestial-llama": { rise, falls, flight: spit, impact: splash, ring: hoof },
} as const;
