/**
 * The spells of fire: the ball and its burst, the wall that is laid flame by flame, the rock from the
 * sky with its shadow and its explosion, and the fire it leaves on the floor, and the being that comes out of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";

import { ball, curve, limb, pixels } from "../creatures/figure";

import type { Animation, Depths, Effect } from "./effect";

import { animate, around, FIRE, flame, patch, puffs, rays, ring, scatter } from "./effect";

/** Fire from its edge to its heart. */
const FLAME: Depths = ["R", "r", "f", "w"];

/** The smoke a burst leaves: uneven clouds that rise, thin out and keep an ember while they are new. */
function drawSmoke(effect: Effect, radius: number, share: number): void {
	let left = (1 - share) / 0.4;
	let clouds = Array.from({ length: 9 }, (_, index) => {
		let [x, y] = around(index * 0.382, radius * (0.3 + Math.sqrt((index + 0.5) / 9) * 0.42));
		let size = radius * (0.13 + scatter(index, 21) * 0.1) * (0.3 + left * 0.85);
		let up = y - (share - 0.6) * radius * 0.5 * (0.5 + scatter(index, 22));
		return [0, 1, 2, 3].map((lobe) => {
			let [dx, dy] = around(lobe / 4 + scatter(index, 23), size * 0.95, 0.6);
			return { x: x + dx, y: up + dy, size: size * (0.7 + scatter(index + lobe, 24) * 0.5) };
		});
	}).flat();
	let layer = (up: number, grown: number, key: string): Shape[] =>
		clouds.map(({ size, x, y }) =>
			ball(x - size * up * 0.4, y - size * up, size * grown, size * grown, key),
		);
	effect.draw(
		...layer(0, 1, "K"),
		...layer(0.3, 0.86, "k"),
		...layer(0.7, 0.5, left > 0.7 ? "r" : "s"),
	);
}

/** A burst of fire that opens until its clouds go out, as wide as the place it hurts. */
function burst(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2.3 + 10);
	let timing = {
		frames,
		rate,
		loops: false,
		width: size,
		height: size,
		anchor: [size / 2, size / 2] as const,
	};
	return animate(timing, FIRE, (effect, frame) => {
		let share = frame / (frames - 1);
		if (frame === 0) {
			effect.draw(
				...rays(8, 0, radius * 0.7, radius * 0.16, "f", 0.5),
				ball(0, 0, radius * 0.42, radius * 0.42, "f"),
			);
			effect.mark(
				...rays(8, 0, radius * 0.5, radius * 0.08, "w", 0.5),
				ball(0, 0, radius * 0.3, radius * 0.3, "w"),
			);
			return;
		}
		let opened = radius * (0.4 + Math.sqrt(share) * 0.36);
		let cloud = radius * 0.4 * (1.15 - share * 0.75);
		let tones = ["fr", "frR", "rRk"][Math.min(2, Math.floor(share * 4))]!;
		if (share < 0.6)
			effect.draw(ball(0, 0, opened, opened, "r"), ...puffs(9, opened, cloud, tones, share));
		else drawSmoke(effect, radius, share);
		if (share < 0.6)
			effect.mark(
				...puffs(7, opened * 0.6, cloud * 0.8, "ff", share + 0.5),
				ball(0, 0, opened * (0.7 - share * 0.4), opened * (0.7 - share * 0.4), "w"),
			);
		effect.mark(
			...Array.from({ length: 10 }, (_, index) => {
				let [x, y] = around(
					index / 10 + 0.03,
					radius * (0.6 + share * 0.45) * (0.85 + scatter(index, 9) * 0.2),
				);
				return ball(
					x,
					y - share * 3,
					1.1 - share * 0.5,
					1.1 - share * 0.5,
					share > 0.7 ? "r" : "f",
				);
			}),
		);
	});
}

/** A ball of fire that flies to the right, by the middle of the ball. */
const flight = animate(
	{ width: 30, height: 18, anchor: [21, 9], frames: 4, rate: 14, loops: true },
	FIRE,
	(effect, frame) => {
		let wave = [0, 1.6, 0, -1.6][frame]!;
		let tail = (reach: number, size: number, key: string): Shape =>
			limb(
				curve([
					[0, 0],
					[-6, wave * 0.4],
					[-reach, wave],
				]),
				size,
				0.4,
				key,
			);
		effect.draw(
			tail(18, 6.2, "R"),
			limb(
				[
					[-3, -3],
					[-12, -5.5 - wave * 0.4],
				],
				2.4,
				0.3,
				"R",
			),
			limb(
				[
					[-3, 3],
					[-13, 5.2 - wave * 0.4],
				],
				2.4,
				0.3,
				"R",
			),
		);
		effect.mark(tail(14, 5.2, "r"), tail(9, 4.2, "f"), ball(0.6, -0.4, 3, 2.8, "w"));
		effect.mark(
			ball(-16, -4 - wave * 0.6, 0.7, 0.7, "f"),
			ball(-19, 3 + wave * 0.5, 0.6, 0.6, "r"),
		);
	},
);

/** A flame of the wall. Laid ten units apart and turned by its frame, they read as one fire. */
function wallFlame(tall: (frame: number) => number, frames: number, loops: boolean): Animation {
	return animate(
		{ width: 22, height: 36, anchor: [11, 32], frames, rate: 9, loops },
		FIRE,
		(effect, frame) => {
			let size = tall(frame);
			let lean = [2, -1, -2.4, 1][frame % 4]!;
			effect.mark(ball(0, 0.6, 10, 2.8, "d"));
			effect.draw(
				...flame([-4.6, 0.5], size * (0.5 + (frame % 2) * 0.12), -lean, FLAME),
				...flame([4.8, 0.3], size * (0.62 - (frame % 2) * 0.12), lean, FLAME),
				...flame([0, 1], size, lean, FLAME),
			);
			effect.mark(
				ball(lean * 2, -size * 2.6 - 1, 0.6, 0.6, "f"),
				ball(-lean * 3, -size * 1.9, 0.6, 0.6, "r"),
			);
		},
	);
}

/** The rock on its way down, by the middle of the rock, with its fire above it. */
const rock = animate(
	{ width: 40, height: 66, anchor: [18, 50], frames: 4, rate: 14, loops: true },
	FIRE,
	(effect, frame) => {
		let wave = [0, 2, 0, -2][frame]!;
		let tail = (reach: number, size: number, key: string): Shape =>
			limb(
				curve([
					[0, 0],
					[4 + wave * 0.3, -reach * 0.45],
					[9 + wave, -reach],
				]),
				size,
				0.5,
				key,
			);
		effect.draw(
			tail(44, 13, "R"),
			limb(
				[
					[-9, -2],
					[-7 - wave * 0.5, -22],
				],
				4,
				0.4,
				"R",
			),
			limb(
				[
					[10, -3],
					[17 + wave * 0.5, -24],
				],
				4,
				0.4,
				"R",
			),
		);
		effect.mark(tail(36, 11.4, "r"), tail(26, 9.6, "f"), tail(17, 7, "w"));
		effect.draw(
			ball(0, 2, 10, 9.6, "kkK"),
			ball(-5, -3, 4.6, 4, "kK"),
			ball(6, -1, 4.4, 4.6, "kK"),
		);
		let cracks: Point[][] = [
			[
				[-7, 1],
				[-2, 4],
				[-3, 9],
			],
			[
				[-2, 4],
				[4, 2],
				[8, 5],
			],
			[
				[2, -6],
				[4, 2],
			],
		];
		effect.mark(
			...cracks.map((joints) => limb(joints, 0.9, 0.6, "r")),
			ball(-2, 4, 1.4, 1.4, "f"),
			ball(4, 2, 1.2, 1.2, "f"),
		);
	},
);

/** The shadow of the rock as it comes down, which fills the place it will hurt. */
const shadow = animate(
	{ width: 88, height: 88, anchor: [44, 44], frames: 6, rate: 6 / 0.7, loops: false },
	FIRE,
	(effect, frame) => {
		let radius = 42 * (0.4 + (frame / 5) * 0.6);
		effect.mark(
			ring(42, 1.5, "R", 1, 16, frame / 48),
			ball(0, 0, radius, radius, "D"),
			ball(0, 0, radius * 0.72, radius * 0.72, "d"),
		);
	},
);

/** Fire that stays on the floor for a while, low enough to see who stands in it. */
const ground = animate(
	{ width: 66, height: 72, anchor: [33, 38], frames: 4, rate: 8, loops: true },
	FIRE,
	(effect, frame) => {
		effect.mark(patch(30, "d", "D"));
		let spots = Array.from({ length: 15 }, (_, index) =>
			around(index * 0.382, 4 + Math.sqrt(index / 15) * 22),
		).sort((one, other) => one[1] - other[1]);
		for (let [index, [x, y]] of spots.entries()) {
			let beat = (frame + index) % 4;
			effect.draw(
				...flame(
					[x, y + 3],
					2.6 + scatter(index, 5) * 1.6 + [0, 0.7, 1.1, 0.4][beat]!,
					[1, 0, -1, 0][beat]!,
					FLAME,
				),
			);
		}
	},
);

/** Smoke from a flame that went out, for the end of a wall. */
const ends = animate(
	{ width: 22, height: 36, anchor: [11, 32], frames: 3, rate: 9, loops: false },
	FIRE,
	(effect, frame) => {
		if (frame === 0)
			effect.draw(
				...flame([0, 1], 4.4, 1.5, FLAME),
				...flame([-5, 0.5], 2.6, -1, FLAME),
				...flame([5, 0.5], 2.4, 1, FLAME),
			);
		if (frame === 1)
			effect.draw(
				...flame([1, 1], 2.4, 0.6, ["R", "r", "r", "f"]),
				ball(-3, -7, 3, 2.6, "kK"),
				ball(3, -11, 2.2, 2, "kK"),
			);
		if (frame === 2)
			effect.mark(pixels(["K.K", ".K."], -4, -14), pixels(["K"], 3, -18), ball(0, 0.6, 8, 2, "d"));
	},
);

/** The ball of fire: it flies, and it bursts, small at first and as wide as its explosion later on. */
const fireball = { flight, impact: burst(12, 5, 20), explosion: burst(30, 6, 16) };

/** The wall of flames, one flame at a time: it rises, burns and goes out. */
const wallOfFlames = {
	rise: wallFlame((frame) => 3 + frame * 2, 3, false),
	area: wallFlame((frame) => [8.6, 9.6, 9, 10][frame]!, 4, true),
	ends,
};

/** The rock from the sky: its shadow, its fall, its explosion and the fire it leaves. */
const meteor = { shadow, flight: rock, impact: burst(42, 7, 14), area: ground };

/** The floor catches fire in a circle, and a column of flames stands up in its middle. */
const kindles = animate(
	{ width: 60, height: 66, anchor: [30, 50], frames: 9, rate: 12, loops: false },
	FIRE,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		let wide = 8 + 14 * Math.min(1, share * 2);
		effect.mark(ring(wide, 2, share > 0.7 ? "R" : "f", 0.45, share > 0.5 ? 9 : 0, share));
		if (open < 0.1) return;
		effect.mark((x, y) => (Math.hypot(x, y / 0.45) < wide * open * 0.8 ? "d" : null));
		for (let index = 0; index < 9; index++) {
			let [x, y] = around(index / 9 + 0.05, wide * 0.8, 0.45);
			let size = (2.6 + scatter(index, frame) * 2.4) * open;
			effect.draw(...flame([x, y], size, scatter(index, frame + 9) * 3 - 1.5, FLAME));
		}
		effect.draw(...flame([0, 3], 8.5 * open, [2, -1, -2, 1][frame % 4]!, FLAME));
	},
);

/** An ember on the floor: a coal that breathes under a flame low enough to walk over. */
const ember = animate(
	{ width: 26, height: 22, anchor: [13, 14], frames: 4, rate: 8, loops: true },
	FIRE,
	(effect, frame) => {
		effect.mark(patch(9, "d", "D"));
		for (let index = 0; index < 4; index++) {
			let [x, y] = around(index * 0.29 + 0.1, 2 + index * 1.4, 0.6);
			let beat = [0, 0.6, 1, 0.4][(frame + index) % 4]!;
			effect.draw(...flame([x, y + 2], 1.8 + beat, beat - 0.5, FLAME));
		}
	},
);

/** The being of fire: it rises, leaves embers, strikes all around it and bursts. */
const fireElemental = {
	rise: kindles,
	embers: ember,
	falls: burst(20, 6, 14),
	slam: burst(38, 6, 16),
	explosion: burst(54, 7, 14),
};

/** What every spell of fire shows. */
export const FIRE_ANIMATIONS = {
	fireball,
	"wall-of-flames": wallOfFlames,
	meteor,
	"fire-elemental": fireElemental,
} as const;
