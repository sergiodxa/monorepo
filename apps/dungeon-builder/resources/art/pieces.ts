/**
 * What stands on a tile: the chest, the nest, the two traps and the gate adventurers come through, with what
 * the dead leave on the floor. Each piece has the look it takes while it is spent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PieceId } from "~/app/services/game/types";

import type { Drawing } from "./drawing";
import type { Vec, Volume } from "./volume";

import { cos, sin } from "./numbers";
import { render } from "./render";
import { ball, box, drum, limb, move, rotation, shifted } from "./volume";

/** Half the side of a tile, in the units of the volumes. */
export const HALF_TILE = 22.6;

const ORIGIN: Vec = [0, 0, 0];

/** Turns a drum on its side, so its flat faces look to +q and back. */
const ON_ITS_SIDE = rotation(0, 0, Math.PI / 2);

function draw(volumes: Volume[], yaw = 0): Drawing {
	return render({ volumes, marks: [] }, { yaw });
}

/** Coins and a few jewels scattered over a mound, which reaches as far as `size` and as high as `top`. */
function treasure(size: Vec, top: number, count: number): Volume[] {
	let coins: Volume[] = [];
	for (let index = 0; index < count; index += 1) {
		let angle = index * 2.4;
		let far = Math.sqrt((index + 0.4) / count);
		let at: Vec = [
			cos(angle) * far * size[0],
			sin(angle) * far * size[1],
			top + size[2] * Math.sqrt(1 - far * far * 0.9),
		];
		if (index % 9 === 4) coins.push(ball(at, [1.8, 1.8, 2], "red"));
		else if (index % 11 === 7) coins.push(ball(at, [1.8, 1.8, 2], "ether*"));
		else {
			let lean = rotation(cos(angle) * 0.7, 0, sin(angle) * 0.7);
			coins.push(...move([drum(at, 2.3, 0.7, index % 3 === 0 ? "gold*" : "gold")], lean, at));
		}
	}
	return [ball([0, 0, top], size, "gold"), ...coins];
}

/** The large chest. Full, its gold overflows; empty, the light finds nothing inside. */
function chest(full: boolean): Drawing {
	let bands = [-11.4, 0, 11.4];
	let volumes: Volume[] = [
		box([0, 0, 7.4], [9.6, 15, 7.4], "leather", 1),
		...bands.map((q) => box([0, q, 7.6], [10.3, 1.5, 7.8], "gold")),
		box([9.8, 0, 11], [1.2, 3.2, 3.6], "gold"),
		ball([11, 0, 10.4], [0.9, 1, 1.5], "pit"),
		...move([drum([-9.6, 0, 19], 7, 15, "leather")], ON_ITS_SIDE, [-9.6, 0, 19]),
		...bands.flatMap((q) =>
			move([drum([-9.6, q, 19], 7.8, 1.5, "gold")], ON_ITS_SIDE, [-9.6, q, 19]),
		),
	];
	if (full) {
		volumes.push(...shifted(treasure([8, 13.4, 5], 14, 30), [0.4, 0, 0]));
		for (let [f, q] of [
			[15, 8],
			[17, 5],
			[14, -10],
			[18, -7],
		] as const) {
			volumes.push(drum([f, q, 0.7], 2.4, 0.7, "gold*"));
		}
	} else {
		volumes.push(
			box([0, 0, 14.8], [9.4, 14.8, 0.7], "leather"),
			box([0, 0, 15.3], [7.6, 13, 0.6], "pit"),
			ball([3, -6, 15.8], [1.6, 1.6, 0.8], "gold"),
		);
	}
	return draw(volumes, Math.PI / 2);
}

/** The nest of a lair: a ring of branches around old fur, with the bones of what was eaten in it. */
function nest(occupied: boolean): Drawing {
	let volumes: Volume[] = [ball([0, 0, 1.6], [14, 14, 3], "crust")];
	for (let index = 0; index < 34; index += 1) {
		let angle = index * 0.55;
		let layer = index % 3;
		let radius = 16.4 - layer * 1.2 + ((index * 7) % 5) * 0.4;
		let turn = 0.34 + ((index * 5) % 4) * 0.06;
		let height = 2 + layer * 2.3;
		let from: Vec = [cos(angle) * radius, sin(angle) * radius, height];
		let to: Vec = [
			cos(angle + turn) * (radius + 1.4),
			sin(angle + turn) * (radius + 1.4),
			height + 1.8,
		];
		volumes.push(limb(from, to, 1.7, 1.1, index % 4 === 1 ? "wood" : "straw"));
	}
	if (occupied) {
		volumes.push(
			ball([1, -5, 5.4], [3.6, 3.4, 3.4], "bone"),
			ball([3.6, -5, 3.8], [2, 2.2, 1.6], "bone"),
			ball([4.2, -3.6, 6], [0.9, 1, 1.1], "pit"),
			ball([4.2, -6.4, 6], [0.9, 1, 1.1], "pit"),
			limb([-4, 2, 4.6], [6, 7, 4.8], 1.1, 1.1, "bone"),
			ball([-4, 2, 4.8], [1.8, 1.8, 1.6], "bone"),
			ball([6, 7, 5], [1.8, 1.8, 1.6], "bone"),
			ball([-6, -3, 4], [4, 5, 2.6], "leather"),
		);
	}
	return draw(volumes);
}

/** The frame of the pit spikes come out of. */
function pit(): Volume[] {
	let side = 17.4;
	return [
		box([0, 0, 0.1], [side, side, 0.4], "pit"),
		...[-1, 1].flatMap((way) => [
			box([way * side, 0, 0.5], [1.3, side + 1.3, 0.9], "rust"),
			box([0, way * side, 0.5], [side + 1.3, 1.3, 0.9], "rust"),
		]),
		...[-1, 1].flatMap((f) =>
			[-1, 1].map((q) => ball([f * side, q * side, 1.4], [1.7, 1.7, 1.4], "steel")),
		),
	];
}

/** Spikes, up and with blood on them, or down in their holes while they rearm. */
function spikes(up: boolean): Drawing {
	let places = [-11, 0, 11];
	let volumes = pit();
	for (let f of places) {
		for (let q of places) {
			let height = up ? 19 : 3.4;
			volumes.push(limb([f, q, 0], [f, q, height], up ? 2.7 : 1.7, 0.2, up ? "steel*" : "steel"));
			if (!up) volumes.push(ball([f, q, 0.4], [2.7, 2.7, 0.6], "dark"));
		}
	}
	if (up) volumes.push(ball([11, 0, 12], [1.7, 1.7, 2.2], "red"));
	return draw(volumes);
}

/** The puddle that holds whoever steps on it: wet and bubbling, or a dry crust. */
function sticky(wet: boolean): Drawing {
	let lobes: [number, number, number][] = [
		[0, 0, 12],
		[8, 7, 8],
		[-8, 8, 7.4],
		[7, -9, 7],
		[-9, -6, 8],
		[13, -1, 5],
		[-2, 14, 5],
		[-1, -14, 4.6],
	];
	if (!wet) {
		let crust = lobes.map(([f, q, r]) => ball([f, q, 0], [r * 0.9, r * 0.9, 0.9], "crust"));
		let cracks = [
			limb([-12, 3, 0.9], [2, -2, 1], 0.8, 0.6, "pit"),
			limb([2, -2, 1], [11, 6, 0.9], 0.7, 0.5, "pit"),
			limb([2, -2, 1], [4, -13, 0.8], 0.7, 0.5, "pit"),
			limb([-4, 1, 1], [-3, 12, 0.8], 0.7, 0.5, "pit"),
		];
		return draw([...crust, ...cracks, ball([-9, -6, 0.8], [2.4, 2.4, 1], "slime")]);
	}
	return draw([
		...lobes.map(([f, q, r]) => ball([f, q, 0], [r, r, 1.8], "slime")),
		ball([4, 4, 0.8], [4, 4, 2.6], "ooze"),
		ball([-7, -5, 0.8], [3.2, 3.2, 2.2], "ooze"),
		ball([8, -8, 0.6], [2.2, 2.2, 1.8], "ooze"),
		ball([-6, 9, 0.6], [2.4, 2.4, 1.8], "ooze"),
		ball([-1, 14, 0.4], [1.5, 1.5, 1.6], "ooze"),
		ball([14, 0, 0.4], [1.5, 1.5, 1.6], "ooze"),
	]);
}

/** A piece, by its state. */
export function piece(id: PieceId, state: "ready" | "spent"): Drawing {
	let ready = state === "ready";
	if (id === "chest") return chest(ready);
	if (id === "nest") return nest(ready);
	if (id === "spikes") return spikes(ready);
	return sticky(ready);
}

/**
 * The gate at the edge of the floor, on the side people come from: an old arch with the last steps down from
 * the city behind it, still in daylight.
 */
export function entrance(): Drawing {
	let volumes: Volume[] = [];
	for (let side of [-1, 1]) {
		for (let level = 0; level < 5; level += 1) {
			let wide = level % 2 === 0 ? 4.6 : 4;
			volumes.push(box([-15, side * 16.6, 4 + level * 8], [4.6, wide, 3.9], "slate", 1));
		}
		volumes.push(
			box([-15, side * 16.6, 1], [6, 6, 1.6], "slate"),
			limb([-9.6, side * 16.6, 24], [-9, side * 16.6, 30], 1.4, 1.9, "wood"),
			limb([-9, side * 16.6, 32], [-9, side * 16.6, 39], 2.4, 0.3, "day*"),
		);
	}
	for (let index = 0; index < 7; index += 1) {
		let angle = (index / 6) * Math.PI;
		let block = box([-15, 0, 0], [4.8, 4.2, 4.2], index === 3 ? "gold" : "slate", 1);
		volumes.push(
			...move(
				[block],
				rotation(0, 0, Math.PI / 2 - angle),
				[-15, 0, 0],
				[0, cos(angle) * 16.4, 42 + sin(angle) * 13],
			),
		);
	}
	volumes.push(
		box([-20, 0, 30], [0.8, 13, 26], "glare"),
		box([-15, 0, 1.6], [4, 13, 1.8], "straw"),
		box([-17, 0, 5], [2.4, 13, 2], "straw"),
		box([-18.4, 0, 9], [1.4, 13, 2.4], "straw*"),
		box([-6, 0, 0.2], [5, 10, 0.5], "rust"),
	);
	return draw(volumes);
}

/** What a dead adventurer left: an open sack of coins, or a sword and a helmet over a shield. */
export function belongings(kind: "gold" | "gear"): Drawing {
	if (kind === "gold") {
		return draw([
			ball([-4, 2, 5.4], [6.4, 6.6, 5.8], "leather"),
			limb([-3.6, 2, 10], [-3, 2, 14], 2.2, 3.4, "leather"),
			drum([-3.4, 2, 11.4], 3, 0.8, "red"),
			...shifted(treasure([5.6, 6.4, 2.6], 0.4, 13), [6, -2, 0]),
			drum([13, 4, 0.7], 2.2, 0.7, "gold*"),
			drum([3, -11, 0.7], 2.2, 0.7, "gold*"),
		]);
	}
	let facing = rotation(1.15, Math.PI / 4);
	let shield = move(
		[
			drum(ORIGIN, 8.6, 0.9, "steel"),
			drum([0, 0, 1], 6.8, 0.8, "red"),
			ball([0, 0, 1.8], [2.4, 2.4, 1.6], "gold"),
		],
		facing,
		ORIGIN,
		[-3, -3, 7.6],
	);
	return draw([
		...shield,
		limb([-1, 12, 1.6], [-8, -8, 21], 1.7, 1.5, "steel*"),
		limb([-8, -8, 21], [-9.4, -12, 25], 1.4, 0.3, "steel*"),
		limb([-1, 12, 1.6], [-0.4, 14, 0.8], 1.3, 1.3, "leather"),
		limb([2.4, 11, 4.4], [-4, 9.4, 2.6], 1.3, 1.3, "gold"),
		ball([8.6, 0, 3.8], [4.8, 4.6, 4.6], "steel"),
		limb([11.6, -2.8, 4.4], [11.6, 3.4, 4.4], 1.2, 1.2, "gold"),
		limb([8, 0, 8.2], [3.6, 1, 9], 1.6, 1.8, "red"),
	]);
}
