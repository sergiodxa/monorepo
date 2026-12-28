/**
 * The cleric: white cloth with a gold stole, a gold mace and a red book kept against the chest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vec, Volume } from "../volume";

import { ball, limb } from "../volume";

import type { Poses } from "./poses";
import type { Body, Member } from "./rig";

import { FACE, hand, walk } from "./rig";

/** A shoe under the robe. */
const SHOE: Pick<Member, "upper" | "lower" | "tip"> = {
	upper: null,
	lower: null,
	tip: [ball([0, 0, 0], [3.4, 2.4, 1.9], "leather")],
};

/** A cross of golden light, larger with `size`. */
function blessing(at: Vec, size: number): Volume[] {
	let [f, q, z] = at;
	return [
		limb([f, q, z - size * 1.5], [f, q, z + size], 1.4, 1.4, "day*"),
		limb([f, q - size, z], [f, q + size, z], 1.4, 1.4, "day*"),
	];
}

const BODY: Body = {
	waist: [0, 0, 19],
	torso: [
		limb([0, 0, 25], [0, 0, 19], 5.6, 6.6, "white"),
		ball([0, 0, 28.4], [6, 8.2, 4.4], "white"),
		ball([0.5, 0, 30.6], [5.6, 7.4, 2], "gold"),
		ball([6.4, 0.4, 25.4], [1.4, 2.3, 2.4], "gold"),
		limb([4.6, 1, 24], [6.4, 1, 18], 2.2, 2.4, "gold"),
	],
	neck: [1, 0, 31],
	head: [
		ball([2.4, 0, 35], [5, 4.8, 5.2], "skin"),
		ball([0.4, 0, 36.4], [6, 6, 5.9], "white"),
		limb([-1, 0, 34], [-3, 0, 27], 5.6, 5, "white"),
		limb([7, 0, 34], [8.4, 0, 33.6], 1.2, 1.1, "skin"),
		ball([0.8, 0, 38], [6.6, 6.4, 1.6], "gold"),
		ball([7, 0, 38.4], [1.1, 1.5, 1.7], "red"),
		limb([5.4, -1.8, 30.8], [5.4, 1.8, 30.8], 1.9, 1.9, "leather"),
	],
	face: [
		{ at: [7, 2.8, 34.8], rows: ["wo"], colors: FACE },
		{ at: [7, -1.9, 34.8], rows: ["ow"], colors: FACE },
	],
	leftArm: {
		root: [0, 8, 28],
		joint: [1, 12, 21.6],
		end: [8, 13.8, 20.4],
		upper: { start: 3, end: 3, finish: "white" },
		lower: { start: 3, end: 3.9, finish: "white" },
		tip: hand("skin", 2.4),
		held: [
			limb([0.4, -0.4, -5.4], [0.4, 2.2, 9.6], 1.25, 1.25, "wood"),
			limb([0.4, 2.2, 9.6], [0.4, 3, 13.6], 1.7, 3.4, "gold"),
			ball([4, 3.2, 14.6], [1.5, 1.5, 1.7], "gold"),
			ball([0.4, 6.6, 14.6], [1.5, 1.5, 1.7], "gold"),
			ball([0.4, 3.6, 18.2], [1.5, 1.5, 1.7], "gold"),
			ball([-2, -0.2, 14.6], [1.5, 1.5, 1.7], "gold"),
		],
	},
	rightArm: {
		root: [1, -8, 28],
		joint: [5, -11, 22],
		end: [10.4, -7.6, 21],
		upper: { start: 3, end: 3, finish: "white" },
		lower: { start: 3, end: 3.6, finish: "white" },
		tip: hand("skin", 2.2),
		held: [
			limb([1.6, -3.4, 3], [2, 2.6, 3], 2.5, 2.5, "red"),
			limb([3, -2.8, 0.6], [3.2, 2, 0.6], 2, 2, "red"),
			limb([4.2, -0.6, 4.6], [4.6, -0.6, 0], 0.9, 0.9, "gold"),
		],
	},
	leftLeg: { ...SHOE, root: [0, 4, 14], joint: [2, 4, 8], end: [8, 4, 1.8] },
	rightLeg: { ...SHOE, root: [0, -4, 14], joint: [1, -4, 8], end: [2, -4, 1.8] },
	cloth: (sway) => [
		limb([0, 0, 23], [-sway * 0.5, sway * 0.8, 4.5], 5.6, 9, "white", 0.3),
		limb([6, 1, 20], [8.4 - sway * 0.4, 1 + sway * 1.6, 4], 2.4, 3, "gold", 0.3),
		ball([0, 0, 18.4], [6.8, 7.4, 1.6], "red"),
	],
};

/** The cleric and their stances: a short blow with the mace, and both hands up to heal. */
export const cleric: Poses = {
	body: BODY,
	seed: 4,
	stand: [
		{},
		{
			torso: { pitch: 0.03 },
			head: { pitch: 0.05 },
			leftHand: [0, 0.4, 0.6],
			rightHand: [0, 0, 0.5],
		},
	],
	walk: walk(BODY, {
		frames: 8,
		stride: 9.4,
		lift: 2.8,
		leftSwing: 3.4,
		rightSwing: 1,
		drop: 0,
		lean: 0.05,
		turn: 0.1,
	}).map((stance) => ({ ...stance, hips: [0, 0, Math.abs(stance.sway ?? 0) < 0.8 ? 1 : 0] })),
	attack: [
		{
			hips: [-1, 0, 0],
			torso: { pitch: -0.06, yaw: 0.25 },
			leftHand: [-5, 0, 8],
			leftHeld: { pitch: -0.5 },
		},
		{
			hips: [-1.6, 0, 0],
			torso: { pitch: -0.12, yaw: 0.4 },
			head: { yaw: -0.25 },
			leftHand: [-8, 0, 14],
			leftHeld: { pitch: -0.9 },
		},
		{
			hips: [1.6, 0, 0],
			torso: { pitch: 0.1, yaw: 0 },
			leftHand: [4, -2, 8],
			leftHeld: { pitch: 0.6 },
			sway: 1,
		},
		{
			hips: [2.6, 0, -0.6],
			torso: { pitch: 0.26, yaw: -0.35 },
			head: { pitch: -0.16, yaw: 0.2 },
			leftHand: [7, -4, -1],
			leftHeld: { pitch: 1.4 },
			rightHand: [-3, 0, 0],
			sway: 1,
		},
		{
			hips: [2.4, 0, -0.6],
			torso: { pitch: 0.26, yaw: -0.38 },
			head: { pitch: -0.16, yaw: 0.2 },
			leftHand: [6, -5, -3],
			leftHeld: { pitch: 1.6 },
			rightHand: [-3, 0, 0],
			sway: 1,
		},
		{
			hips: [1, 0, 0],
			torso: { pitch: 0.08, yaw: -0.1 },
			leftHand: [2, -2, 0],
			leftHeld: { pitch: 0.6 },
		},
	],
	hurt: [
		{
			hips: [-2, 0, 0],
			torso: { pitch: -0.24, yaw: -0.15 },
			head: { pitch: -0.25 },
			leftHand: [-2, 4, 5],
			leftHeld: { roll: 0.6 },
			rightHand: [-2, -2, 5],
		},
		{
			hips: [-1, 0, -1],
			torso: { pitch: 0.22, yaw: -0.1 },
			head: { pitch: 0.24 },
			leftHand: [-1, 1, -2],
			leftHeld: { pitch: 0.3, roll: 0.4 },
			rightHand: [-1, 1, 2],
		},
	],
	work: [
		{
			torso: { pitch: 0 },
			head: { pitch: -0.12 },
			leftHand: [2, 0, 12],
			leftHeld: { pitch: 0.1 },
			rightHand: [0, 0, 7],
			extra: blessing([20, 0, 32], 2),
		},
		{
			torso: { pitch: -0.05 },
			head: { pitch: -0.18 },
			leftHand: [2, 0, 15],
			leftHeld: { pitch: 0.05 },
			rightHand: [1, 0, 9],
			extra: blessing([21, 0, 35], 3.6),
		},
		{
			torso: { pitch: -0.05 },
			head: { pitch: -0.18 },
			leftHand: [2, 0, 14],
			leftHeld: { pitch: 0.05 },
			rightHand: [1, 0, 8],
			extra: blessing([21, 0, 37], 2.6),
		},
	],
};
