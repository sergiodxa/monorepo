/**
 * What joins two floors: the opening the core leaves behind when it goes deeper, with steps down into the
 * dark, and the foot of the same stairs on the floor below, where whoever comes down arrives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art";

import type { Color } from "./colors";
import type { Finish, Volume } from "./volume";

import { MATERIALS, OUTLINE, PALETTES } from "./colors";
import { render } from "./render";
import { ball, box, limb } from "./volume";

/** Half the side of the opening in the floor. */
const OPENING = 19;

/** How long and how high each step down is. */
const TREAD = 5.4;
const RISE = 4;

/** How far the view moves along each axis of the floor for each unit it goes down. */
const SLANT = Math.sqrt(1.5);

/** Light on the treads, step by step: stone near the floor, then the cold light that comes from below. */
const TREADS: readonly Color[] = [
	MATERIALS.slate[4],
	MATERIALS.slate[3],
	MATERIALS.drained[2],
	MATERIALS.ether[1],
	MATERIALS.ether[2],
];

const RISERS: readonly Color[] = [
	MATERIALS.slate[1],
	MATERIALS.slate[0],
	MATERIALS.drained[0],
	MATERIALS.ether[0],
	MATERIALS.ether[1],
];

/** Light on the wall beside the steps, row by row; below these only the cold light reaches it. */
const WALL: readonly Color[] = [MATERIALS.slate[2], MATERIALS.drained[1]];

/** The steps people come down by, from the lowest one up into the dark. */
const UP: readonly Finish[] = ["slate*", "slate*", "slate", "slate", "dark"];

/** What is seen through a place of the opening: the view goes down from it until it meets stone. */
function seenAt(f: number, q: number): Color {
	let before = stepAt(f);
	for (let deep = 0; deep < 40; deep += 0.1) {
		let ahead = f - deep * SLANT;
		let aside = q - deep * SLANT;
		if (ahead < -OPENING) return MATERIALS.slate[1];
		if (aside < -OPENING) return wallAt(ahead, deep);
		let step = stepAt(ahead);
		if (deep >= 1 + step * RISE) {
			let tones = step === before ? TREADS : RISERS;
			return tones[Math.min(step, tones.length - 1)] ?? OUTLINE;
		}
		before = step;
	}
	return OUTLINE;
}

/** Which step is under a place, counting from the entrance. */
function stepAt(f: number): number {
	return Math.max(0, Math.floor((f + OPENING) / TREAD));
}

/** The wall beside the steps, in rows of stones that lose the light as they go down. */
function wallAt(f: number, deep: number): Color {
	let row = Math.floor(deep / 4.6);
	let isJoint = deep % 4.6 < 0.9 || (f + 40 + row * 4) % 8 < 0.9;
	if (isJoint) return MATERIALS.slate[0];
	return WALL[row] ?? MATERIALS.ether[0];
}

/** The stairs that go down. The steps descend away from the entrance, so whoever arrives walks onto the first. */
function down(): Bitmap {
	let whole = new Bitmap({ width: 96, height: 96, anchor: { x: 48, y: 48 }, palettes: PALETTES });
	for (let y = 0; y < whole.height; y += 1) {
		for (let x = 0; x < whole.width; x += 1) {
			let across = (x + 0.5 - whole.anchor.x) * Math.SQRT2;
			let along = (y + 0.5 - whole.anchor.y) * 2 * Math.SQRT2;
			let [f, q] = [(along + across) / 2, (along - across) / 2];
			if (Math.abs(f) > OPENING || Math.abs(q) > OPENING) continue;
			whole.set(x, y, seenAt(f, q));
		}
	}
	let rim: Volume[] = [-1, 1].flatMap((side) => [
		box([side * 20.4, 0, 0.2], [1.6, 22, 0.8], "slate", 0.6),
		box([0, side * 20.4, 0.2], [22, 1.6, 0.8], "slate", 0.6),
	]);
	let edge = render({ volumes: rim, marks: [] });
	return whole.stamp(edge, 48, 48).trim();
}

/** The stairs people come down by, on the edge of the floor: a square gate of rough stone, dark inside. */
function up(): Bitmap {
	let volumes: Volume[] = [box([-21.6, 0, 26], [0.8, 13, 24], "pit")];
	for (let [index, finish] of UP.entries()) {
		let high = 2.2 + index * 4.2;
		volumes.push(box([-1.6 - index * 4.4, 0, high / 2], [2.6, 12.6, high / 2], finish, 0.4));
	}
	for (let side of [-1, 1]) {
		volumes.push(
			box([-8, side * 15.4, 5], [11, 2.8, 5], "slate", 0.8),
			box([-17, side * 15.6, 14], [5, 4.6, 13], "slate", 1),
			box([-17, side * 15.6, 33], [4.6, 4.2, 6.4], "slate", 1),
			limb([-10, side * 15.4, 10], [-10, side * 15.4, 15], 1.7, 1.3, "bone"),
			limb([-10, side * 15.4, 16], [-10, side * 15.4, 20.4], 1.6, 0.3, "ether*"),
		);
	}
	volumes.push(
		box([-17, 0, 43], [5.6, 21, 4], "slate", 1),
		box([-17, 0, 48.6], [4.4, 13, 2.4], "slate", 1),
		ball([-11, 0, 43], [1, 3, 3], "drained"),
	);
	return render({ volumes, marks: [] });
}

/** The stairs, by where they lead. */
export function stairs(to: "down" | "up"): Bitmap {
	return to === "down" ? down() : up();
}
