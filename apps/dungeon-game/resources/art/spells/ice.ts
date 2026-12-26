/**
 * The spells of ice: a splinter that flies, a storm of snow in a circle, and the crystals that close on
 * somebody and break, with the frozen floor they leave,
 * and the being that spreads the cold around itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import { animate, around, ICE, patch, rays, ring, scatter, splinter } from "./effect";

/** A flake: a dot when it is far and a small cross when it is near. */
function flake([x, y]: Point, size: number): Shape[] {
	if (size < 0.6) return [ball(x, y, 0.6, 0.6, "i")];
	return [
		limb(
			[
				[x - size, y],
				[x + size, y],
			],
			0.45,
			0.45,
			"w",
		),
		limb(
			[
				[x, y - size],
				[x, y + size],
			],
			0.45,
			0.45,
			"w",
		),
	];
}

/** Splinters that fly away from where ice broke, as far as it hurts. */
function shatter(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 14);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		ICE,
		(effect, frame) => {
			let share = frame / (frames - 1);
			let count = radius > 20 ? 14 : 7;
			if (frame === 0) {
				effect.draw(
					...rays(count, 0, radius * 0.75, radius * 0.13, "j"),
					ball(0, 0, radius * 0.36, radius * 0.36, "i"),
				);
				effect.mark(
					...rays(count, 0, radius * 0.55, radius * 0.06, "w"),
					ball(0, 0, radius * 0.26, radius * 0.26, "w"),
				);
				return;
			}
			if (radius > 20)
				effect.mark(
					ring(radius * (0.5 + share * 0.5), 5 * (1 - share) + 1, share > 0.6 ? "g" : "h"),
				);
			for (let index = 0; index < count; index++) {
				let turn = (index + scatter(index, 1) * 0.5) / count;
				let away = radius * (0.35 + Math.sqrt(share) * 0.6) * (0.75 + scatter(index, 2) * 0.25);
				let long = (radius > 20 ? 6.4 : 4.2) * (1.15 - share * 0.75);
				effect.draw(
					...splinter(around(turn, away), turn, long, long * 0.36, share > 0.7 ? "j" : "i", "j"),
				);
			}
			for (let index = 0; index < count; index++) {
				effect.mark(
					...flake(
						around(
							(index + 0.5) / count,
							radius * (0.3 + share * 0.6) * (0.6 + scatter(index, 4) * 0.4),
						),
						1.1 - share * 0.6,
					),
				);
			}
		},
	);
}

/** A splinter that flies to the right, by its middle. */
const flight = animate(
	{ width: 32, height: 14, anchor: [18, 7], frames: 3, rate: 14, loops: true },
	ICE,
	(effect, frame) => {
		effect.mark(
			limb(
				[
					[-6, 0],
					[-16 + frame, 0],
				],
				1,
				0.4,
				"g",
			),
			limb(
				[
					[-4, -3],
					[-12 - frame, -3],
				],
				0.5,
				0.3,
				"h",
			),
			limb(
				[
					[-4, 3],
					[-14 + frame * 2, 3],
				],
				0.5,
				0.3,
				"h",
			),
		);
		effect.draw(
			flat(
				[
					[12, 0],
					[3, -4.4],
					[-7, -2],
					[-10, 0],
				],
				"i",
			),
			flat(
				[
					[12, 0],
					[3, 4.4],
					[-7, 2],
					[-10, 0],
				],
				"J",
			),
			flat(
				[
					[12, 0],
					[3, 1.4],
					[-10, 0],
					[3, -1.6],
				],
				"j",
			),
		);
		effect.mark(
			limb(
				[
					[-2, -1.8],
					[4, -2.6],
				],
				0.6,
				0.6,
				"w",
			),
			...flake([-11 - frame * 1.5, frame % 2 === 0 ? -4 : 4], 1),
		);
		if (frame === 1) effect.mark(...flake([4, -3], 2));
	},
);

/** A storm of snow that turns inside of a circle. A third of a turn brings it back to its first frame. */
function blizzardOf(radius: number): Animation {
	let size = radius * 2 + 8;
	let frames = 6;
	return animate(
		{
			width: size,
			height: size + 12,
			anchor: [size / 2, size / 2 + 12],
			frames,
			rate: 12,
			loops: true,
		},
		ICE,
		(effect, frame) => {
			let spin = frame / frames / 3;
			effect.mark(patch(radius, "D", "d"));
			let gusts = [0, 1, 2].flatMap((arm) =>
				[0.94, 0.74, 0.52, 0.3].map((share, index): Shape => (x, y) => {
					let distance = Math.hypot(x, y) / radius;
					let turn = Math.atan2(y, x) / (Math.PI * 2) - spin - arm / 3 - index * 0.13;
					let along = (((turn % 1) + 1) % 1) / 0.24;
					if (along > 1) return null;
					let off = Math.abs(distance - share + along * 0.05) * radius;
					if (off > 1.9 * Math.sin(along * Math.PI) * (0.4 + along * 0.6)) return null;
					return along > 0.55 ? "w" : "i";
				}),
			);
			effect.mark(...gusts);
			let count = Math.round(radius * 0.36);
			for (let index = 0; index < count; index++) {
				for (let arm of [0, 1, 2]) {
					let turn = spin + (arm + scatter(index, 11)) / 3;
					let [x, y] = around(turn, radius * Math.sqrt(0.04 + scatter(index, 12) * 0.86));
					let high = scatter(index, 13) * 10;
					effect.mark(...flake([x, y - high], 0.4 + scatter(index, 14) * 1.5));
				}
			}
		},
	);
}

/** A crystal that stands on its foot and leans, with a lit side and a shaded one that let through what they hold. */
function crystal([x, y]: Point, wide: number, tall: number, lean: number): Shape[] {
	let top: Point = [x + lean, y - tall];
	let [left, right]: [Point, Point] = [
		[x - wide + lean * 0.7, y - tall + wide * 1.5],
		[x + wide + lean * 0.7, y - tall + wide * 1.9],
	];
	let ridge: Point = [x - wide * 0.1 + lean * 0.6, y - tall + wide * 2.2];
	return [
		flat([top, left, [x - wide, y], [x, y + wide * 0.4], ridge], "h"),
		flat([top, right, [x + wide, y], [x, y + wide * 0.4], ridge], "G"),
		flat([top, left, ridge], "w"),
		flat([top, right, ridge], "g"),
	];
}

/** The crystals that hold somebody, by the feet of who is inside. */
function drawPrison(effect: Effect, grown: number, cracks: number): void {
	let grow = (wide: number, tall: number): [number, number] => [
		wide * (0.6 + grown * 0.4),
		tall * grown,
	];
	effect.mark(patch(19, "d", "D"));
	effect.draw(...crystal([-12, -1], ...grow(4.4, 26), -3));
	effect.draw(...crystal([12, -1], ...grow(4.4, 23), 3.4));
	effect.draw(...crystal([0, 3], ...grow(10.5, 41), 0));
	effect.draw(...crystal([-9, 5], ...grow(3.8, 14), -3));
	effect.draw(...crystal([8.6, 5.6], ...grow(3.4, 11), 3));
	let lines: Point[][] = [
		[
			[-2, -30],
			[2, -22],
			[-3, -16],
			[1, -9],
		],
		[
			[2, -22],
			[8, -19],
		],
		[
			[-3, -16],
			[-9, -13],
		],
		[
			[1, -9],
			[6, -4],
		],
		[
			[1, -9],
			[-5, -3],
		],
	];
	effect.mark(...lines.slice(0, cracks).map((joints) => limb(joints, 0.7, 0.4, "o")));
}

/** The frozen floor, with the light that crosses it. */
const ground = animate(
	{ width: 64, height: 64, anchor: [32, 32], frames: 4, rate: 4, loops: true },
	ICE,
	(effect, frame) => {
		effect.mark(patch(30, "g", "h"));
		let lines: Point[][] = [
			[
				[-22, -6],
				[-8, -10],
				[2, -3],
				[16, -8],
				[24, -4],
			],
			[
				[2, -3],
				[-3, 9],
				[4, 20],
			],
			[
				[-8, -10],
				[-6, -22],
			],
			[
				[-3, 9],
				[-16, 15],
			],
			[
				[16, -8],
				[14, 8],
				[21, 14],
			],
		];
		effect.mark(
			...lines.map((joints) => limb(joints, 0.5, 0.4, "j")),
			...lines.map((joints) =>
				limb(
					joints.map(([x, y]): Point => [x, y - 0.8]),
					0.4,
					0.3,
					"w",
				),
			),
		);
		let glints: Point[] = [
			[-14, 3],
			[9, -18],
			[8, 12],
			[-4, -16],
		];
		effect.mark(...flake(glints[frame]!, 2.6), ...flake(glints[(frame + 2) % 4]!, 1.2));
		for (let index = 0; index < 9; index++)
			effect.draw(
				...splinter(
					[around(index / 9, 27)[0], around(index / 9, 27)[1] - 1.5],
					-0.25 + (scatter(index, 6) - 0.5) * 0.12,
					3 + scatter(index, 8) * 1.6,
					1.5,
					"i",
					"j",
				),
			);
	},
);

const PRISON = { width: 48, height: 62, anchor: [24, 50] } as const;

/** The splinter: it flies, and it breaks on what it hits. */
const shard = { flight, impact: shatter(12, 4, 18) };

/** The storm of snow, at the size it starts with and at the one it grows to. */
const blizzard = { area: blizzardOf(36), wide: blizzardOf(50) };

/** The crystals: they rise, hold, crack just before the end and break, and may leave the floor frozen. */
const icePrison = {
	rise: animate({ ...PRISON, frames: 3, rate: 16, loops: false }, ICE, (effect, frame) =>
		drawPrison(effect, [0.3, 0.72, 1.08][frame]!, 0),
	),
	hold: animate({ ...PRISON, frames: 4, rate: 4, loops: true }, ICE, (effect, frame) => {
		drawPrison(effect, 1, 0);
		let glints: Point[] = [
			[-5, -28],
			[3, -12],
			[-12, -16],
			[9, -20],
		];
		effect.mark(...flake(glints[frame]!, 2.4));
	}),
	cracks: animate({ ...PRISON, frames: 3, rate: 6, loops: false }, ICE, (effect, frame) =>
		drawPrison(effect, 1, [1, 3, 5][frame]!),
	),
	impact: shatter(24, 5, 16),
	explosion: shatter(40, 6, 16),
	area: ground,
};

/** Crystals come out of the floor in a circle and close on whoever rises between them. */
const freezes = animate(
	{ width: 68, height: 70, anchor: [34, 52], frames: 9, rate: 12, loops: false },
	ICE,
	(effect, frame) => {
		let share = frame / 8;
		let tall = Math.sin(Math.min(1, share * 1.1) * Math.PI);
		effect.mark(patch(6 + 10 * Math.min(1, share * 2.4), share > 0.8 ? "D" : "g", "h"));
		if (tall < 0.08) return;
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8 + 0.06, 22, 0.5);
			effect.draw(...crystal([x, y], 3.2, (9 + scatter(index, 3) * 8) * tall, x * 0.16));
		}
		effect.draw(...crystal([0, 3], 7, 36 * tall, 0));
		for (let index = 0; index < 6; index++)
			effect.mark(...flake([scatter(index, 21) * 50 - 25, -scatter(index, 22) * 40 * share], 1.6));
	},
);

/** The cold on the floor around the being of ice: frost, its edge, and the snow that turns over it. */
const frost = animate(
	{ width: 112, height: 112, anchor: [56, 56], frames: 6, rate: 6, loops: true },
	ICE,
	(effect, frame) => {
		effect.mark(patch(52, "D", "D"));
		effect.mark(ring(50, 1, "h", 1, 12, frame / 72));
		for (let index = 0; index < 16; index++) {
			let turn = index / 16 + scatter(index, 40) * 0.05 + frame / 96;
			let far = 16 + scatter(index, 41) * 30;
			let beat = (frame + index) % 6;
			effect.mark(...flake(around(turn, far), beat < 3 ? 0.9 + beat * 0.4 : 0.5));
		}
		for (let index = 0; index < 12; index++) {
			let turn = index / 12 + 0.03;
			effect.mark(
				...splinter(around(turn, 47), turn + 0.5, 4 + scatter(index, 42) * 3, 1, "h", "g"),
			);
		}
	},
);

/** The being of ice: it rises between crystals, chills the floor around it and breaks. */
const iceElemental = {
	rise: freezes,
	aura: frost,
	impact: shatter(16, 5, 18),
	falls: shatter(24, 6, 14),
	explosion: shatter(50, 7, 14),
};

/** What every spell of ice shows. */
export const ICE_ANIMATIONS = {
	shard,
	blizzard,
	"ice-prison": icePrison,
	"ice-elemental": iceElemental,
} as const;
