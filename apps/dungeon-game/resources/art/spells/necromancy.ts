/**
 * What necromancy shows: the ground opening as a skeleton rises, its bones coming apart, and the darkness
 * a mage throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../creatures/figure";

import { ball, limb, pixels } from "../creatures/figure";

import type { Animation, Depths } from "./effect";

import { animate, around, DARKNESS, flame, NECROMANCY, puffs, rays, ring, scatter } from "./effect";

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

/** Pale fire that licks up around the feet of a foe that rose again, in a loop. */
const SOUL: Animation = animate(
	{ frames: 6, rate: 10, loops: true, width: 44, height: 40, anchor: [22, 32] },
	NECROMANCY,
	(effect, frame) => {
		let share = frame / 6;
		effect.mark(ring(12, 1.4, "S", 0.45, 9, share / 9));
		for (let tongue = 0; tongue < 6; tongue++) {
			let [x, y] = around(tongue / 6 + 0.04, 12, 0.45);
			let tall = 3 + Math.sin((share + scatter(tongue, 3)) * Math.PI * 2) * 1.8;
			effect.mark(...flame([x, y], tall, scatter(tongue, frame) * 2 - 1, PALE));
		}
		for (let spark = 0; spark < 3; spark++) {
			let up = (share + spark / 3) % 1;
			let x = (scatter(spark, 5) - 0.5) * 22;
			effect.mark(ball(x, -4 - up * 22, 1, 1, up > 0.6 ? "g" : "s"));
		}
	},
);

/** The pale fire that leaves a raised foe as it falls: it climbs in a column, thins out and is gone. */
const LEAVING: Animation = animate(
	{ frames: 9, rate: 13, loops: false, width: 48, height: 64, anchor: [24, 52] },
	NECROMANCY,
	(effect, frame) => {
		let share = frame / 8;
		let wide = 9 * (1 - share * 0.7);
		effect.mark(ring(8 + share * 10, 1.6, share > 0.6 ? "g" : "s", 0.45, share > 0.4 ? 9 : 0));
		for (let tongue = 0; tongue < 6; tongue++) {
			let x = (scatter(tongue, 1) - 0.5) * 2 * wide;
			let y = -6 - share * (18 + scatter(tongue, 2) * 16);
			let tall = 9 * (1 - share) + 1.5;
			effect.mark(...flame([x, y], tall, scatter(tongue, frame) * 2 - 1, PALE));
		}
		for (let ash = 0; ash < 8; ash++) {
			if (share > 0.7 && ash % 2 === frame % 2) continue;
			let x = (scatter(ash, 4) - 0.5) * 34 * Math.min(1, share * 1.6);
			let y = -14 * (1 - Math.min(1, share * 1.8)) * scatter(ash, 6) + scatter(ash, 7) * 4;
			effect.mark(ball(x, y, 1.3, 1, ash % 2 === 0 ? "K" : "S"));
		}
	},
);

/** Pale fire that bursts out of the ground around a point, as wide as the place it hurts. */
function erupting(radius: number): Animation {
	let size = Math.ceil(radius * 2.3 + 12);
	return animate(
		{ frames: 7, rate: 15, loops: false, width: size, height: size, anchor: [size / 2, size / 2] },
		NECROMANCY,
		(effect, frame) => {
			let share = (frame + 1) / 7;
			let wide = radius * Math.min(1, 0.4 + share * 0.75);
			effect.mark(ring(wide, 2, share > 0.7 ? "g" : "h", 1, share > 0.5 ? 11 : 0, share * 0.2));
			if (share > 0.85) return;
			for (let tongue = 0; tongue < 9; tongue++) {
				let [x, y] = around(tongue / 9 + share * 0.1, wide * 0.7, 1);
				let tall = radius * 0.28 * (1 - share * 0.8) + 1.5;
				effect.mark(...flame([x, y], tall, scatter(tongue, frame) * 2 - 1, PALE));
			}
			if (frame < 2) effect.mark(...rays(7, 2, wide, 1.6, "w", 0.2));
		},
	);
}

/** The spell of the warrior. */
const skeletonWarrior = { rise: rising(20), falls: BONES } as const;

/** The spell of the archer. */
const skeletonArcher = { rise: rising(20), falls: BONES, impact: LANDING } as const;

/** The spell of the mage. */
const skeletonMage = {
	rise: rising(24),
	falls: BONES,
	flight: FLIGHT,
	impact: bursting(11, 5),
	explosion: bursting(26, 7),
} as const;

/** The spell that raises a foe. */
const raiseFallen = {
	rise: rising(26),
	falls: LEAVING,
	aura: SOUL,
	impact: LANDING,
	explosion: erupting(40),
} as const;

/** What every spell of necromancy shows. */
export const NECROMANCY_ANIMATIONS = {
	"skeleton-warrior": skeletonWarrior,
	"skeleton-archer": skeletonArcher,
	"skeleton-mage": skeletonMage,
	"raise-fallen": raiseFallen,
} as const;
