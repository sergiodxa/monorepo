/**
 * What shines by itself: the core, where the spring of éter rises out of the rock, and the ánimas of the dead
 * on their way to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ClassId } from "~/app/services/game/types";

import type { Drawing } from "./drawing";
import type { Finish, Mark, Vec, Volume } from "./volume";

import { MATERIALS } from "./colors";
import { blank, cropped, dot, stamp } from "./drawing";
import { cos, hypot, sin } from "./numbers";
import { render } from "./render";
import { ball, drum, limb, move, rotation, shifted } from "./volume";

/** How many looks the core has, from empty to full, and how many pictures make each one move. */
export const CORE_LEVELS = 6;
export const CORE_FRAMES = 8;

/** How many pictures make an ánima move. */
export const ANIMA_FRAMES = 6;

const TURN = Math.PI * 2;

/** The basin of the spring: two steps of stone and four claws of gold that hold the éter in the air. */
function basin(): Volume[] {
	let volumes: Volume[] = [
		drum([0, 0, 1.6], 21.4, 1.6, "slate"),
		drum([0, 0, 5.4], 16.6, 2.4, "slate"),
		drum([0, 0, 8.6], 14.6, 1, "gold"),
	];
	for (let index = 0; index < 4; index += 1) {
		let angle = (index / 4) * TURN;
		let at = (far: number, height: number): Vec => [cos(angle) * far, sin(angle) * far, height];
		volumes.push(
			ball(at(17, 4), [3.4, 3.4, 3.4], "gold"),
			limb(at(17, 5), at(21.4, 15), 2.7, 2.4, "gold"),
			limb(at(21.4, 15), at(21.6, 28), 2.4, 1.9, "gold"),
			limb(at(21.6, 28), at(17, 37), 1.9, 0.5, "gold"),
		);
	}
	return volumes;
}

/** The core at one of its levels, from 0, dry, to the last one, about to overflow. */
export function core(level: number, frame: number): Drawing {
	let full = level / (CORE_LEVELS - 1);
	let phase = (frame / CORE_FRAMES) * TURN;
	let volumes = basin();
	if (level === 0) {
		volumes.push(
			drum([0, 0, 9], 12.4, 0.8, "pit"),
			limb([0, 0, 10], [0.6, 0, 19], 3, 3.8, "drained"),
			limb([0.6, 0, 19], [0, 0, 29], 3.8, 0.5, "drained"),
			limb([4, 3, 9], [6, 5, 16], 2, 0.4, "drained"),
			limb([-2, 5, 9], [-3, 8, 14], 1.7, 0.4, "drained"),
		);
		if (frame % 4 === 1) volumes.push(ball([4, 3.4, 19], [1, 1, 1], "ether*"));
		return render({ volumes, marks: [] });
	}
	let bob = sin(phase) * 1.6;
	let size = (5.4 + full * 9) * (1 + sin(phase + 1) * 0.04);
	let middle = 25 + full * 10 + bob;
	volumes.push(drum([0, 0, 9.2], 12.4, 0.8, "pool"));
	for (let index = 0; index < 5; index += 1) {
		let angle = (index / 5) * TURN + sin(phase + index) * 0.2;
		let far = 9 + sin(phase + index * 2.5);
		let foot: Vec = [cos(angle) * far, sin(angle) * far, 10];
		let high = 13 + full * 4 + sin(phase + index * 2.5) * 1.6;
		let tip: Vec = [cos(angle + 0.5) * (far - 2), sin(angle + 0.5) * (far - 2), high];
		volumes.push(limb(foot, tip, 1.8, 0.4, "ether"));
	}
	volumes.push(
		limb([0, 0, 10], [0, 0, middle - size * 0.6], 1.6 + full, 1 + full, "ether*"),
		ball([0, 0, middle], [size, size, size], "ether"),
		limb([0, 0, middle + size * 0.2], [0, 0, middle + size * 2], size * 0.94, 0.4, "ether"),
		...swirl(middle, size, phase),
	);
	let sparks = 1 + level;
	for (let index = 0; index < sparks; index += 1) {
		let angle = (index / sparks) * TURN + 0.5 + sin(phase + index * 2.6) * 0.3;
		let far = size + 5 + (index % 2) * 2.4;
		let height = middle + 4 + sin(phase + index * 1.9) * 3 + ((index % 3) - 1) * 6;
		let shard: Volume[] = [
			limb([0, 0, 0], [0, 0, 3.2], 1.5, 0.3, "ether*"),
			limb([0, 0, 0], [0, 0, -3.2], 1.5, 0.3, "ether*"),
		];
		volumes.push(...shifted(shard, [cos(angle) * far, sin(angle) * far, height]));
	}
	return halo(render({ volumes, marks: [] }), middle * 0.866 + size * 0.4, size, phase);
}

/** Two bright currents that climb around the drop of éter, a fifth of a turn in each full animation. */
function swirl(middle: number, size: number, phase: number): Volume[] {
	let currents: Volume[] = [];
	for (let start of [0, TURN / 2]) {
		let at = (step: number): Vec => {
			let up = -0.75 + step * 0.19;
			let far = size * Math.sqrt(Math.max(0, 1 - up * up));
			let angle = start + phase / 2 + step * 0.42;
			return [cos(angle) * far, sin(angle) * far, middle + up * size];
		};
		for (let step = 0; step < 6; step += 1) {
			currents.push(limb(at(step), at(step + 1), size * 0.13, size * 0.13, "ether*"));
		}
	}
	return currents;
}

/** Adds the glow around the core: two flat rings behind it, the only pixels here that let others through. */
function halo(drawing: Drawing, height: number, size: number, phase: number): Drawing {
	let reach = Math.ceil(size + 14);
	let around = blank(
		drawing.width + reach * 2,
		drawing.height + reach * 2,
		drawing.anchorX + reach,
		drawing.anchorY + reach,
	);
	let glow = MATERIALS.ether[2];
	for (let y = 0; y < around.height; y += 1) {
		for (let x = 0; x < around.width; x += 1) {
			let far = hypot(x + 0.5 - around.anchorX, y + 0.5 - (around.anchorY - height));
			let breath = sin(phase);
			if (far < size + 5 + breath * 0.8) dot(around, x, y, glow, 88);
			else if (far < size + 11 + breath * 1.4) dot(around, x, y, glow, 40);
		}
	}
	stamp(around, drawing, around.anchorX, around.anchorY);
	return cropped(around);
}

/** The light of each class, and the shape by which it is still known. */
const SOULS: Record<ClassId, { finish: Finish; ink: string; sign: Volume[] }> = {
	warrior: {
		finish: "soulRed*",
		ink: "701430",
		sign: [
			ball([-1, 0, 33], [6.6, 6.8, 5], "red*"),
			limb([5, 0, 34], [5.4, 0, 28], 1.1, 0.9, "red*"),
			limb([1, 0, 38], [-3, 0, 41], 1.6, 2.6, "red*"),
			limb([-3, 0, 41], [-9, 2, 37], 2.6, 1, "red*"),
		],
	},
	mage: {
		finish: "soulBlue*",
		ink: "20207c",
		sign: [
			ball([0, 0, 33.6], [9, 9, 1.4], "blue*"),
			limb([0, 0, 34], [-1, 0, 41], 4.6, 2.4, "blue*"),
			limb([-1, 0, 41], [-5, 1.4, 46], 2.4, 0.7, "blue*"),
		],
	},
	thief: {
		finish: "soulGold*",
		ink: "6c3414",
		sign: [
			ball([-1.4, 0, 30.6], [6.6, 7.2, 7], "hood*"),
			limb([-1, 0, 34], [-6, 0, 39], 4, 0.8, "hood*"),
			limb([4.6, -4, 33.4], [4.6, 4, 33.4], 1.4, 1.4, "hood*"),
		],
	},
	cleric: {
		finish: "soulWhite*",
		ink: "6c5c98",
		sign: Array.from({ length: 10 }, (_, index) => {
			let at = (step: number): Vec => {
				let angle = (step / 10) * TURN;
				return [cos(angle) * 6.6, sin(angle) * 6.6, 41];
			};
			return limb(at(index), at(index + 1), 1.1, 1.1, "gold*");
		}),
	},
};

/** The ánima of a class, floating over its shadowless place with a tail that waves. */
export function anima(id: ClassId, frame: number): Drawing {
	let { finish, ink, sign } = SOULS[id];
	let phase = (frame / ANIMA_FRAMES) * TURN;
	let sway = sin(phase);
	let late = sin(phase - 1.2);
	let last = sin(phase - 2.4);
	let volumes: Volume[] = [
		limb([0, 0, 30], [0, 0, 22], 6, 4.6, finish),
		limb([0, 0, 22], [1, 2 + late * 1.4, 13], 4.8, 3, finish),
		limb([1, 2 + late * 1.4, 13], [-1, -2 + last * 2.4, 6], 3, 1.7, finish),
		limb([-1, -2 + last * 2.4, 6], [1, 1 + last * 3, 1], 1.7, 0.3, finish),
		limb([0, 5, 24], [1, 9, 18 + sway * 1.6], 1.9, 0.5, finish),
		limb([0, -5, 24], [1, -9, 18 - sway * 1.6], 1.9, 0.5, finish),
		...sign,
	];
	let colors = { o: ink };
	let marks: Mark[] = [
		{ at: [5.4, 2.6, 30.6], rows: ["oo", "oo"], colors },
		{ at: [5.4, -1.4, 30.6], rows: ["oo", "oo"], colors },
		{ at: [5.8, 0.8, 26.4], rows: ["o"], colors },
	];
	let still = rotation(0);
	let shift: Vec = [0, 0, 4 + Math.round(sin(phase + 0.6) * 1.4)];
	return render(
		{
			volumes: move(volumes, still, [0, 0, 0], shift),
			marks: marks.map((mark) => ({
				...mark,
				at: [mark.at[0], mark.at[1], mark.at[2] + shift[2]] as const,
			})),
		},
		{ yaw: 0.55 },
	);
}
