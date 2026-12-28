/**
 * What the spells of the body look like: a fist of red light that crosses the room, the plates of a hardened skin,
 * the trails of a frenzy, and the star Castor comes down from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, flat, limb } from "../creatures/figure";

import { animate, around, puffs, rays, ring, scatter } from "./effect";

/** The colors of the body: the red of a heart that beats fast, warm skin, and the linen around the hands. */
export const BODY: Palette = {
	o: "#40101c",
	w: "#ffffff",
	s: "#ffdcc4",
	S: "#f09c84",
	r: "#f04c60",
	R: "#a02844",
	b: "#f8f0e0",
	B: "#c8ac98",
	y: "#ffd870",
	h: "#ffc0c090",
	g: "#ff607070",
	d: "#ff506050",
	D: "#ff506028",
};

/** The same shape somewhere else. */
function moved(shape: Shape, across: number, down: number): Shape {
	return (x, y) => shape(x - across, y - down);
}

/** A closed hand that goes to the right, as large as it is asked for. */
function fist(size: number): Shape[] {
	let finger = (row: number): Shape =>
		limb(
			[
				[0.6 * size, row * 2.3 * size],
				[4.2 * size, row * 2.3 * size],
			],
			1.5 * size,
			1.6 * size,
			"wsS",
		);
	return [
		limb(
			[
				[-9 * size, 0],
				[-5 * size, 0],
			],
			3 * size,
			3.4 * size,
			"bB",
		),
		ball(-1.4 * size, 0, 4.8 * size, 5 * size, "sS"),
		finger(1.6),
		finger(0.55),
		finger(-0.55),
		finger(-1.6),
	];
}

/** The lines between the fingers, the thumb over them and the turns of the linen. */
function creases(size: number): Shape[] {
	let line = (from: Point, to: Point, key: string, width = 0.35): Shape =>
		limb(
			[
				[from[0] * size, from[1] * size],
				[to[0] * size, to[1] * size],
			],
			width * size,
			width * size,
			key,
		);
	return [
		...[-2.5, 0, 2.5].map((y) => line([1.6, y], [5.4, y], "R")),
		line([-3, 3.6], [2.4, 1], "o", 1.5),
		line([-3, 3.4], [2.2, 0.9], "s", 1),
		line([-7.6, -2.8], [-6.4, 2.8], "B"),
		line([-5.4, -3], [-4.2, 3], "B"),
	];
}

const flight = animate(
	{ width: 44, height: 24, anchor: [32, 12], frames: 4, rate: 16, loops: true },
	BODY,
	(effect, frame) => {
		for (let index = 0; index < 5; index++) {
			let y = (index - 2) * 2.6;
			let long = 10 + scatter(index, frame + 11) * 12;
			effect.mark(
				limb(
					[
						[-5, y],
						[-8 - long, y * 0.7],
					],
					1.7,
					0.3,
					index % 2 === 0 ? "g" : "h",
				),
			);
		}
		effect.mark(ball(1, 0, 9.4, 8.2 + (frame % 2) * 0.8, "D"));
		effect.draw(...fist(1)).mark(...creases(1));
	},
);

/** A blow that lands: a star with uneven points, its ring, and what flies from it. */
const impact = animate(
	{ width: 52, height: 52, anchor: [26, 26], frames: 6, rate: 18, loops: false },
	BODY,
	(effect, frame) => {
		let share = frame / 5;
		if (share > 0.2) effect.mark(ring(9 + share * 14, 2.4 - share * 1.6, share > 0.6 ? "g" : "r"));
		if (frame < 4) {
			let star = (size: number, key: string): Shape =>
				flat(
					Array.from({ length: 16 }, (_, index) => {
						let far = index % 2 === 0 ? 0.8 + scatter(index, 13) * 0.35 : 0.45;
						return around(index / 16 + frame * 0.01, far * size);
					}),
					key,
				);
			let size = [11, 17, 14, 8][frame]!;
			effect.draw(star(size, "r"));
			effect.mark(star(size * 0.74, "y"), star(size * 0.46, "w"));
		}
		if (share > 0.3) effect.mark(...puffs(7, 12 + share * 9, 2.6 * (1.15 - share), "hg", share));
	},
);

/** The plates of a hard skin, by the place of their middle around the body. */
const PLATES: ReadonlyArray<Point> = [
	[-9, -18],
	[9, -18],
	[-11, -9],
	[11, -9],
	[-8, -1],
	[8, -1],
	[0, -25],
];

/** A plate with six sides. */
function plate([x, y]: Point, size: number, key: string): Shape {
	return flat(
		Array.from({ length: 6 }, (_, index): Point => {
			let [across, down] = around(index / 6 + 1 / 12, size);
			return [x + across, y + down];
		}),
		key,
	);
}

/** The plates that close around whoever hardens. */
const closing = animate(
	{ width: 72, height: 64, anchor: [36, 46], frames: 7, rate: 16, loops: false },
	BODY,
	(effect, frame) => {
		let share = frame / 6;
		let away = 1 + (1 - Math.min(1, share * 1.5)) * 1.3;
		for (let [x, y] of PLATES) {
			let at: Point = [x * away, -11 + (y + 11) * away];
			let size = 4.8 - share * 0.8;
			effect.draw(plate(at, size, share > 0.6 ? "r" : "S"));
			effect.mark(plate([at[0] - 0.8, at[1] - 0.8], size * 0.55, share > 0.6 ? "w" : "s"));
		}
		if (share > 0.6) effect.mark(ring(8 + share * 14, 1.8, "h", 0.5));
	},
);

/** The glints of a hard skin, which go around the body one plate at a time. */
const plates = animate(
	{ width: 40, height: 44, anchor: [20, 34], frames: 14, rate: 10, loops: true },
	BODY,
	(effect, frame) => {
		for (let [index, at] of PLATES.entries()) {
			let age = (frame / 2 - index + PLATES.length) % PLATES.length;
			if (age > 2) continue;
			let size = 3.8 - age * 0.7;
			effect.mark(plate(at, size, age < 1 ? "r" : "g"), plate(at, size - 1, age < 1 ? "s" : "D"));
		}
	},
);

/** The burst of a frenzy that starts: a heart that beats twice. */
const beating = animate(
	{ width: 72, height: 64, anchor: [36, 44], frames: 8, rate: 16, loops: false },
	BODY,
	(effect, frame) => {
		let share = (frame % 4) / 3;
		let isLast = frame > 3;
		effect.mark(
			moved(
				ring((isLast ? 14 : 8) + share * 14, 2.6 - share * 1.8, share > 0.6 ? "g" : "r"),
				0,
				-10,
			),
		);
		if (share < 0.6)
			effect.mark(
				...rays(9, 12, (isLast ? 26 : 20) - share * 4, 1.6, "h", 0.3).map((ray) =>
					moved(ray, 0, -10),
				),
			);
	},
);

/** The trails that whirl around whoever is in a frenzy. */
const trails = animate(
	{ width: 48, height: 48, anchor: [24, 36], frames: 8, rate: 18, loops: true },
	BODY,
	(effect, frame) => {
		for (let index = 0; index < 3; index++) {
			let turn = frame / 8 + index / 3;
			let high = -4 - index * 7;
			let joints = Array.from({ length: 6 }, (_, step): Point => {
				let [x, y] = around(turn - step * 0.045, 14 - index, 0.36);
				return [x, y + high];
			});
			effect.mark(limb(joints, 1.5, 0.2, "r"), limb(joints.slice(0, 3), 0.7, 0.2, "y"));
		}
		for (let index = 0; index < 5; index++) {
			let climb = (frame / 8 + scatter(index, 17)) % 1;
			let [x] = around(index / 5 + 0.1, 10);
			effect.mark(ball(x, -2 - climb * 26, 0.8, 2 * (1 - climb) + 0.4, "h"));
		}
	},
);

/** A star with five points, as large as it is asked for. */
function star([x, y]: Point, size: number, key: string, turned = 0): Shape {
	return flat(
		Array.from({ length: 10 }, (_, index): Point => {
			let [across, down] = around(index / 10 - 0.25 + turned, index % 2 === 0 ? size : size * 0.45);
			return [x + across, y + down];
		}),
		key,
	);
}

/** The star that comes down, and the light it opens on the floor for Castor to step out of. */
const rise = animate(
	{ width: 64, height: 92, anchor: [32, 76], frames: 10, rate: 13, loops: false },
	BODY,
	(effect, frame) => {
		let share = frame / 9;
		let down = Math.min(1, share * 2);
		effect.mark(ring(8 + share * 14, 1.6, share > 0.8 ? "g" : "r", 0.45, 8, share * 0.3));
		effect.mark(ball(0, 0, 18 * down, 8 * down, "D"));
		if (down < 1) {
			let y = -62 + down * 50;
			effect.mark(
				limb(
					[
						[0, y],
						[0, y - 14],
					],
					3,
					0.4,
					"h",
				),
			);
			effect.draw(star([0, y], 8, "y", frame * 0.05));
			effect.mark(star([0, y], 4.4, "w", frame * 0.05));
			return;
		}
		let open = (share - 0.5) * 2;
		if (open < 0.5)
			effect.mark(...rays(8, 4, 26 - open * 20, 2, "y").map((ray) => moved(ray, 0, -12)));
		if (open < 0.4) effect.mark(ball(0, -12, 6 - open * 8, 6 - open * 8, "w"));
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8, 8 + open * 14, 0.6);
			effect.mark(
				star([x, y - 12 - open * 10], 3 * (1.2 - open), index % 2 === 0 ? "y" : "s", open),
			);
		}
	},
);

/** A star that goes back up. */
const falls = animate(
	{ width: 56, height: 92, anchor: [28, 78], frames: 9, rate: 13, loops: false },
	BODY,
	(effect, frame) => {
		let share = frame / 8;
		if (frame < 3) effect.mark(ball(0, -12, 9 - frame * 2, 13 - frame * 3, "h"));
		effect.mark(...puffs(6, 6 + share * 14, 3.4 * (1.1 - share), "hg", 0.2));
		if (frame === 0) return;
		let y = -14 - share * share * 54;
		let size = 7.5 * (1 - share * 0.6);
		effect.mark(
			limb(
				[
					[0, y],
					[0, y + 6 + share * 16],
				],
				2.4 * (1.2 - share),
				0.3,
				"h",
			),
		);
		effect.draw(star([0, y], size, "y", share * 0.4));
		effect.mark(star([0, y], size * 0.5, "w", share * 0.4));
	},
);

/** What every spell of the body shows. */
export const BODY_ANIMATIONS = {
	"far-fist": { flight, impact },
	"hard-skin": { closing, plates },
	frenzy: { beating, trails },
	castor: { rise, falls },
} as const;
