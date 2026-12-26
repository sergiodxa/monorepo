/**
 * What the spells that call somebody show: the ground opening as an ally rises, its bones or its stones
 * coming apart, the darkness a mage throws, and the blow of a golem on the ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../creatures/figure";

import { ball, limb, pixels } from "../creatures/figure";

import type { Animation, Depths } from "./effect";

import {
	animate,
	around,
	DARKNESS,
	EARTH,
	flame,
	NECROMANCY,
	patch,
	puffs,
	rays,
	ring,
	scatter,
} from "./effect";

/** Pale fire from its edge to its heart. */
const PALE: Depths = ["S", "s", "h", "w"];

/** The ground opens in a circle of pale fire, which climbs and goes out. */
function rising(size: number): Animation {
	let [width, height] = [Math.ceil(size * 2.6), Math.ceil(size * 2.6)];
	let anchor = [width / 2, height * 0.72] as const;
	return animate(
		{ frames: 9, rate: 12, loops: false, width, height, anchor },
		NECROMANCY,
		(effect, frame) => {
			let share = frame / 8;
			let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
			let wide = size * (0.5 + 0.45 * Math.min(1, share * 2.5));
			effect.mark(ring(wide, 1.6, share > 0.75 ? "g" : "s", 0.45, share > 0.5 ? 9 : 0, share));
			if (open < 0.15) return;
			effect.mark((x, y) => (Math.hypot(x, y / 0.45) < wide * open * 0.8 ? "D" : null));
			for (let tongue = 0; tongue < 7; tongue++) {
				let [x, y] = around(tongue / 7 + 0.07, wide * 0.92, 0.45);
				let tall = size * 0.2 * open * (0.7 + scatter(tongue, frame) * 0.6);
				effect.mark(...flame([x, y], tall, scatter(tongue, frame + 9) * 2 - 1, PALE));
			}
		},
	);
}

/** Bones that fly out of where a skeleton stood, land and fade, with its light leaving upwards. */
const BONES: Animation = animate(
	{ frames: 9, rate: 13, loops: false, width: 56, height: 52, anchor: [28, 40] },
	NECROMANCY,
	(effect, frame) => {
		let share = frame / 8;
		for (let bone = 0; bone < 9; bone++) {
			if (share > 0.7 && bone % 3 === frame % 3) continue;
			let away = (scatter(bone, 1) - 0.5) * 44 * Math.min(1, share * 1.4);
			let start = -18 * scatter(bone, 2);
			let height = Math.min(1, share * 1.5);
			let y =
				start * (1 - height) - Math.sin(height * Math.PI) * 11 + height * scatter(bone, 3) * 5;
			let turn = scatter(bone, 4) + share * (bone % 2 === 0 ? 0.6 : -0.6);
			let [dx, dy] = around(turn, 2.6);
			effect.draw(
				limb(
					[
						[away - dx, y - dy],
						[away + dx, y + dy],
					],
					1,
					1,
					bone % 2 === 0 ? "b" : "B",
				),
			);
		}
		if (share < 0.45)
			effect.draw(
				ball(0, -15 + share * 24, 4.6, 4.2, "bB"),
				pixels(["o.o"], -1.5, -15 + share * 24),
			);
		for (let spark = 0; spark < 5; spark++) {
			let x = (scatter(spark, 6) - 0.5) * 18;
			effect.mark(ball(x, -8 - share * (14 + spark * 4), 1.2, 1.2, share > 0.6 ? "g" : "s"));
		}
	},
);

/** A ball of darkness with a tail, which flies to the right. */
const FLIGHT: Animation = animate(
	{ frames: 4, rate: 12, loops: true, width: 30, height: 16, anchor: [21, 8] },
	DARKNESS,
	(effect, frame) => {
		let sway = frame % 2 === 0 ? 1 : -1;
		let tail = (key: string, wide: number, long: number): Shape =>
			limb(
				[
					[-long, sway * 1.6],
					[-long * 0.5, -sway],
					[0, 0],
				],
				0.6,
				wide,
				key,
			);
		effect.mark(tail("G", 4.4, 17), tail("g", 3, 13));
		effect.draw(ball(0, 0, 4.2, 4.2, "P"));
		effect.mark(ball(0.4, 0, 2.9, 2.9, "V"), ball(0.8, 0, 1.6 + (frame % 2) * 0.4, 1.7, "K"));
		effect.mark(ball(1.8, -1.6, 0.9, 0.9, "w"));
	},
);

/** An arrow that lands: a spark of pale fire that opens and splinters that fly back from it. */
const LANDING: Animation = animate(
	{ frames: 4, rate: 16, loops: false, width: 22, height: 20, anchor: [11, 10] },
	NECROMANCY,
	(effect, frame) => {
		let share = (frame + 1) / 4;
		if (frame < 2) effect.mark(ball(0, 0, 3.2 - frame, 3.2 - frame, frame === 0 ? "w" : "h"));
		effect.mark(...rays(5, 2 + share * 4, 4 + share * 5, 1.1, share > 0.6 ? "g" : "s", 0.2));
	},
);

/** Darkness that opens where a dart lands, as wide as the place it hurts. */
function bursting(radius: number, frames: number): Animation {
	let size = Math.ceil(radius * 2.3 + 8);
	return animate(
		{ frames, rate: 15, loops: false, width: size, height: size, anchor: [size / 2, size / 2] },
		DARKNESS,
		(effect, frame) => {
			let share = (frame + 1) / frames;
			let wide = radius * Math.min(1, 0.35 + share * 0.8);
			if (share < 0.75) {
				let puff = radius * 0.28 * (1.1 - share * 0.6);
				effect.draw(...puffs(8, wide * 0.68, puff, "PVK", share * 0.3));
				effect.mark(ball(0, 0, wide * 0.5 * (1 - share), wide * 0.5 * (1 - share), "p"));
			}
			effect.mark(ring(wide, 1.8, share > 0.7 ? "g" : "p", 1, share > 0.5 ? 10 : 0, share * 0.4));
			if (frame === 0) effect.mark(...rays(6, 0, wide, 1.4, "w", 0.3));
		},
	);
}

/** Stones that burst out of a middle and fall around it, with their dust. */
function stones(radius: number, count: number): Animation {
	let [width, height] = [Math.ceil(radius * 2.4 + 10), Math.ceil(radius * 1.9 + 20)];
	let anchor = [width / 2, height * 0.62] as const;
	return animate(
		{ frames: 8, rate: 12, loops: false, width, height, anchor },
		EARTH,
		(effect, frame) => {
			let share = frame / 7;
			let out = Math.min(1, share * 1.5);
			effect.mark(
				ring(radius * (0.4 + out * 0.6), 3, share > 0.6 ? "g" : "h", 0.55, share > 0.4 ? 11 : 0),
			);
			if (share < 0.85) {
				effect.mark(...puffs(9, radius * out * 0.6, radius * 0.17 * (1.2 - share), "hhg", share));
			}
			for (let stone = 0; stone < count; stone++) {
				if (share > 0.75 && stone % 2 === frame % 2) continue;
				let far = radius * (0.45 + scatter(stone, 1) * 0.5) * out;
				let [x, y] = around(stone / count + scatter(stone, 2) * 0.05, far, 0.55);
				let up = Math.sin(out * Math.PI) * radius * 0.35 * (0.6 + scatter(stone, 3));
				let size = 1.8 + scatter(stone, 4) * 2.4;
				effect.draw(ball(x, y - up, size, size * 0.85, "erR"));
			}
		},
	);
}

/** The ground opens for a golem: a crack that lets stones and pale light out. */
const EARTH_RISES: Animation = animate(
	{ frames: 9, rate: 12, loops: false, width: 72, height: 60, anchor: [36, 42] },
	EARTH,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		effect.mark(patch(8 + 18 * Math.min(1, share * 2), "D", "d"));
		effect.mark(ring(12 + share * 16, 2, share > 0.6 ? "g" : "h", 0.45, 9, share));
		for (let stone = 0; stone < 9; stone++) {
			let [x, y] = around(stone / 9, 22 * Math.min(1, 0.4 + share), 0.45);
			let size = (1.6 + scatter(stone, 1) * 2) * Math.max(0.3, open);
			effect.draw(ball(x, y - open * 14 * scatter(stone, 2), size, size, "erR"));
		}
	},
);

/** The spell of the warrior. */
export const skeletonWarrior = { rise: rising(20), falls: BONES } as const;

/** The spell of the archer. */
export const skeletonArcher = { rise: rising(20), falls: BONES, impact: LANDING } as const;

/** The spell of the mage. */
export const skeletonMage = {
	rise: rising(24),
	falls: BONES,
	flight: FLIGHT,
	impact: bursting(11, 5),
	explosion: bursting(26, 7),
} as const;

/** The spell of the golem. */
export const golem = {
	rise: EARTH_RISES,
	falls: stones(26, 14),
	slam: stones(40, 16),
	explosion: stones(48, 26),
} as const;
