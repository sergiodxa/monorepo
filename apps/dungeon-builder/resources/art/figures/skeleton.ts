/**
 * The skeleton: bare bones around an empty chest, thick at the joints, with a notched old sword and a rag. The
 * bones shine a little so they stay apart from the dark behind them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vec, Volume } from "../volume";

import { ball, limb } from "../volume";

import type { Poses } from "./poses";
import type { Body, Member } from "./rig";

import { FACE, walk } from "./rig";

/** One pair of ribs, from the spine around to the front, where the lowest pair stays open. */
function ribs(z: number, width: number, open: boolean): Volume[] {
	return [1, -1].flatMap((side) => {
		let back: Vec = [-3.6, side * 1, z + 1.4];
		let outer: Vec = [-0.4, side * width, z + 0.4];
		let front: Vec = [3.4, side * (width - 1.4), z - 0.8];
		let middle: Vec = [4.8, side * (open ? 2.6 : 0.6), z - 0.6];
		return [
			limb(back, outer, 0.85, 0.95, "bone"),
			limb(outer, front, 0.95, 0.95, "bone"),
			limb(front, middle, 0.95, 0.85, "bone"),
		];
	});
}

/** A foot of long bones. */
const FOOT: Volume[] = [
	ball([0, 0, -1.2], [2.2, 2, 1.8], "bone"),
	...[-1.7, 0, 1.7].map((q) => limb([0.6, q * 0.6, -1.4], [5.6, q * 1.2, -2.4], 1.1, 1, "bone")),
];

/** A hand of thin fingers closed on something. */
const HAND: Volume[] = [
	ball([0, 0, 0], [2, 2, 2], "bone"),
	...[-1.6, 0, 1.6].map((q) => limb([1, q, 0], [3, q * 1.2, -1.6], 0.95, 0.85, "bone")),
];

const LEG: Pick<Member, "upper" | "lower" | "tip" | "guard"> = {
	upper: { start: 1.7, end: 1.35, finish: "bone" },
	lower: { start: 1.35, end: 1.2, finish: "bone" },
	tip: FOOT,
	guard: [ball([0.4, 0, 0], [2, 2, 2], "bone")],
};

const ARM: Pick<Member, "upper" | "lower" | "tip" | "guard"> = {
	upper: { start: 1.4, end: 1.2, finish: "bone" },
	lower: { start: 1.2, end: 1.2, finish: "bone" },
	tip: HAND,
	guard: [ball([0, 0, 0], [1.75, 1.75, 1.75], "bone")],
};

const BODY: Body = {
	waist: [0, 0, 20],
	torso: [
		ball([-0.4, 0, 30.4], [4, 5.8, 6.6], "pit"),
		limb([-2.6, 0, 19], [-3, 0, 37], 1.4, 1.4, "bone"),
		...ribs(34.6, 6.6, false),
		...ribs(30.4, 7, false),
		...ribs(26.2, 5.8, true),
		limb([5, 0, 34], [5.2, 0, 29], 1.1, 0.9, "bone"),
		limb([1, -7.6, 36.6], [1, 7.6, 36.6], 1.3, 1.3, "bone"),
		ball([0, 8, 36], [2.4, 2.4, 2.4], "bone"),
		ball([0, -8, 36], [2.4, 2.4, 2.4], "bone"),
		ball([-0.6, 0, 19.6], [3, 5.4, 2.4], "bone"),
		limb([3, 0.4, 19], [4, 0.6, 11.4], 2.6, 1.5, "mauve"),
		limb([-3, 0, 19], [-4.4, 0, 10.6], 2.6, 1.6, "mauve"),
	],
	neck: [0, 0, 38],
	head: [
		ball([1.4, 0, 44.6], [5.2, 4.8, 4.9], "bone*"),
		ball([4.4, 0, 41.6], [2.7, 3.1, 2.2], "bone*"),
		limb([1, 2.8, 39.8], [5.4, 1, 38.6], 1.1, 1.2, "bone"),
		limb([1, -2.8, 39.8], [5.4, -1, 38.6], 1.1, 1.2, "bone"),
	],
	face: [
		{ at: [6.2, 3.6, 45.6], rows: ["ooo", "oco", ".oo"], colors: FACE },
		{ at: [6.4, -0.8, 45.6], rows: ["ooo", "oco", "oo."], colors: FACE },
		{ at: [7.4, 0.8, 42.4], rows: ["o"], colors: FACE },
		{ at: [7, 2, 40.2], rows: ["owowo"], colors: FACE },
	],
	leftArm: {
		...ARM,
		root: [0, 8.4, 35.6],
		joint: [-2.4, 11.6, 28],
		end: [4.4, 12.6, 22.6],
	},
	rightArm: {
		...ARM,
		root: [0, -8.4, 35.6],
		joint: [-1, -12.4, 28.4],
		end: [5.4, -14.4, 25],
		held: [
			limb([-2.4, 0, -3.4], [1, 0, 1], 1, 1, "leather"),
			limb([0.4, 2.8, 2.6], [2.4, -2.8, 2.2], 1.2, 1.2, "rust"),
			limb([1.6, 0, 3], [6.4, -1.4, 13], 1.7, 2, "rust"),
			limb([6.4, -1.4, 13], [8.4, -2, 19], 1.5, 0.6, "rust"),
		],
	},
	leftLeg: { ...LEG, root: [0, 3.6, 18.6], joint: [3.4, 4.8, 11], end: [2, 5, 3.4] },
	rightLeg: { ...LEG, root: [0, -3.6, 18.6], joint: [1.6, -4.8, 11], end: [-3.4, -5, 3.4] },
};

/** The skeleton and its stances: stiff steps, a wide cut, and a chest that rattles when it is hit. */
export const skeleton: Poses = {
	body: BODY,
	seed: 3,
	stand: [{}, { hips: [0, 0, -0.8], head: { roll: 0.1, pitch: 0.06 }, leftHand: [0.4, 0, -0.4] }],
	walk: walk(BODY, {
		frames: 6,
		stride: 6,
		lift: 3.4,
		leftSwing: 5,
		rightSwing: 2,
		drop: 1.2,
		lean: 0.05,
		turn: 0.14,
	}),
	attack: [
		{
			hips: [-1, 0, -0.6],
			torso: { pitch: -0.06, yaw: -0.35 },
			head: { yaw: 0.3 },
			rightHand: [-7, -2, 9],
			rightHeld: { pitch: -0.7 },
		},
		{
			hips: [-2, 0, -1],
			torso: { pitch: -0.14, yaw: -0.6 },
			head: { yaw: 0.5 },
			rightHand: [-10, -1, 14],
			rightHeld: { pitch: -1.2 },
			leftHand: [5, 0, 5],
		},
		{
			hips: [2, 0, 0],
			torso: { pitch: 0.12, yaw: 0.1 },
			rightHand: [5, 1, 9],
			rightHeld: { pitch: 0.5 },
			leftFoot: [3, 0, 2],
			leftHand: [-3, 1, 1],
		},
		{
			hips: [4, 0, -2],
			torso: { pitch: 0.36, yaw: 0.5 },
			head: { pitch: -0.25, yaw: -0.3 },
			rightHand: [8, 7, -4],
			rightHeld: { pitch: 1, yaw: 0.4 },
			leftFoot: [5, 0, 0],
			leftHand: [-8, 0, 4],
		},
		{
			hips: [3.6, 0, -2.2],
			torso: { pitch: 0.34, yaw: 0.6 },
			head: { pitch: -0.25, yaw: -0.4 },
			rightHand: [6, 11, -7],
			rightHeld: { pitch: 1.3, yaw: 0.8 },
			leftFoot: [5, 0, 0],
			leftHand: [-8, 0, 3],
		},
		{
			hips: [1.4, 0, -0.8],
			torso: { pitch: 0.12, yaw: 0.2 },
			rightHand: [3, 5, -2],
			rightHeld: { pitch: 0.6, yaw: 0.3 },
			leftFoot: [2, 0, 1],
		},
	],
	hurt: [
		{
			hips: [-2.4, 0, -0.6],
			torso: { pitch: -0.3, yaw: 0.2 },
			head: { pitch: -0.45, roll: 0.25 },
			leftHand: [2, 4, 9],
			rightHand: [-3, -4, 3],
			rightHeld: { pitch: -0.4, roll: -0.6 },
			rightFoot: [-2, 0, 0],
		},
		{
			hips: [-1.6, 0, -2.6],
			torso: { pitch: 0.24, yaw: 0.2 },
			head: { pitch: 0.4, roll: -0.2 },
			leftHand: [3, -5, 2],
			rightHand: [-2, -2, -4],
			rightHeld: { roll: -0.5 },
			rightFoot: [-2, 0, 0],
		},
	],
	work: [
		{
			hips: [0, 0, -3.6],
			torso: { pitch: 0.42 },
			head: { pitch: -0.1 },
			leftHand: [6, -6, -1],
			rightHand: [0, 0, -4],
			rightHeld: { pitch: 0.2, roll: -0.4 },
		},
		{
			hips: [0, 0, -4],
			torso: { pitch: 0.46, yaw: 0.1 },
			head: { pitch: -0.05, roll: 0.1 },
			leftHand: [5, -8, 2],
			rightHand: [0, 0, -4],
			rightHeld: { pitch: 0.2, roll: -0.4 },
		},
	],
};
