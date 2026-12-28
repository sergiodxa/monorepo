/**
 * The warrior: plate from head to foot, a red plume, a round shield and a straight sword.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Volume } from "../volume";

import { ball, limb } from "../volume";

import type { Poses } from "./poses";
import type { Body, Member } from "./rig";

import { FACE, hand, walk } from "./rig";

const BOOT: Volume[] = [ball([1.4, 0, -1.6], [5, 3.3, 2.8], "steel")];

const LEG: Pick<Member, "upper" | "lower" | "tip" | "guard"> = {
	upper: { start: 3.7, end: 3.1, finish: "dark" },
	lower: { start: 3.2, end: 2.9, finish: "steel" },
	tip: BOOT,
	guard: [ball([1.8, 0, 0.4], [2.7, 2.9, 2.7], "gold")],
};

const BODY: Body = {
	waist: [0, 0, 20],
	torso: [
		ball([0, 0, 20], [5.4, 6.4, 3.8], "leather"),
		limb([4, 0, 20], [5.6, 0, 11], 3.1, 2.6, "red"),
		limb([-3, 0, 20], [-6, 0, 9], 4, 4, "red"),
		ball([0, 0, 27], [6.6, 7.8, 7.6], "steel"),
		ball([2.8, 0, 28.4], [4.9, 5.4, 4.8], "steel"),
		ball([0, 0, 20.8], [6, 7, 1.7], "gold"),
		ball([-0.5, 9.4, 32], [5, 4.5, 4.3], "steel"),
		ball([-0.5, 9.8, 34.4], [3.6, 3.2, 2], "gold"),
		ball([-0.5, -9.4, 32], [5, 4.5, 4.3], "steel"),
	],
	neck: [0, 0, 34],
	head: [
		ball([2, 0, 38], [5, 4.7, 5.2], "skin"),
		ball([0.8, 0, 39.6], [5.9, 5.7, 5.4], "steel"),
		ball([6, 0, 36.6], [2.1, 3.3, 2.4], "skin"),
		limb([5.6, -3.8, 40], [5.6, 3.8, 40], 1.3, 1.3, "gold"),
		limb([6.6, 0, 40.4], [7.3, 0, 36.6], 1.1, 0.8, "gold"),
		limb([1, 0, 45], [-3, 0, 48], 1.7, 2.4, "red"),
		limb([-3, 0, 48], [-9, 0, 43], 2.7, 1.2, "red"),
	],
	face: [
		{ at: [7.4, 2.6, 38.3], rows: ["oo"], colors: FACE },
		{ at: [7.2, -1.6, 38.3], rows: ["oo"], colors: FACE },
	],
	leftArm: {
		root: [0, 10.4, 29],
		joint: [-1, 13.4, 23.5],
		end: [6.4, 13.6, 20.6],
		upper: { start: 2.8, end: 2.5, finish: "dark" },
		lower: { start: 2.9, end: 3.1, finish: "steel" },
		tip: hand("leather", 3),
		held: [
			limb([0.2, -0.6, -3.2], [0.2, 0.8, 3], 1.1, 1.1, "gold"),
			limb([2.2, -2.6, 4.6], [-1.4, 4, 3.2], 1.35, 1.35, "gold"),
			limb([0.4, 1, 4.4], [0.6, 5.8, 22.4], 2, 1.8, "steel"),
			limb([0.6, 5.8, 22.4], [0.6, 6.6, 25.8], 1.7, 0.3, "steel"),
		],
	},
	rightArm: {
		root: [1, -10.4, 29],
		joint: [1.4, -12.6, 24.6],
		end: [6, -11, 24],
		upper: { start: 2.8, end: 2.7, finish: "steel" },
		lower: { start: 2.7, end: 2.7, finish: "steel" },
		tip: [],
		held: [
			ball([3.4, 2.2, -1.4], [2.2, 8, 9], "steel"),
			ball([4.4, 2.2, -1.4], [1.8, 6.7, 7.7], "red"),
			ball([5.6, 2.2, -1.4], [1.5, 2.3, 2.6], "gold"),
		],
	},
	leftLeg: { ...LEG, root: [0, 3.75, 19], joint: [4, 5, 12], end: [4, 5, 4] },
	rightLeg: { ...LEG, root: [0, -3.4, 19], joint: [-0.6, -4.5, 12], end: [-3, -4.5, 4] },
};

/** The warrior and their stances: the shield stays in front, and the sword comes down from above. */
export const warrior: Poses = {
	body: BODY,
	seed: 1,
	stand: [
		{},
		{ hips: [0, 0, -0.9], leftHand: [0, 0.3, 0.4], rightHand: [0, 0, 0.4], head: { pitch: 0.04 } },
	],
	walk: walk(BODY, {
		frames: 8,
		stride: 6.4,
		lift: 3.6,
		leftSwing: 4,
		rightSwing: 1.4,
		drop: 1.3,
		lean: 0.07,
		turn: 0.12,
	}),
	attack: [
		{
			hips: [-1, 0, -0.6],
			torso: { pitch: -0.06, yaw: 0.3 },
			leftHand: [-6, 1, 9],
			leftHeld: { pitch: -0.6 },
			rightHand: [2, 2, 2],
		},
		{
			hips: [-2, 0, -1.2],
			torso: { pitch: -0.14, yaw: 0.45 },
			head: { yaw: -0.3 },
			leftHand: [-8, 0, 14],
			leftHeld: { pitch: -1.1, roll: -0.2 },
			rightHand: [3, 3, 3],
		},
		{
			hips: [2.4, 0, 0.4],
			torso: { pitch: 0.1, yaw: -0.05 },
			leftHand: [5, -2, 9],
			leftHeld: { pitch: 0.6, roll: -0.3 },
			rightFoot: [6, 0, 2.6],
			rightHand: [-1, -1, 0],
		},
		{
			hips: [4.4, 0, -2.2],
			torso: { pitch: 0.34, yaw: -0.36 },
			head: { pitch: -0.25, yaw: 0.2 },
			leftHand: [8, -6, -1],
			leftHeld: { pitch: 1.2, roll: -0.4 },
			rightFoot: [9, 0, 0],
			rightHand: [-4, -3, 0],
		},
		{
			hips: [4, 0, -2.4],
			torso: { pitch: 0.32, yaw: -0.46 },
			head: { pitch: -0.25, yaw: 0.3 },
			leftHand: [6, -9, -4],
			leftHeld: { pitch: 1.45, roll: -0.5 },
			rightFoot: [9, 0, 0],
			rightHand: [-4, -3, 0],
		},
		{
			hips: [1.4, 0, -1],
			torso: { pitch: 0.12, yaw: -0.1 },
			leftHand: [3, -3, 0],
			leftHeld: { pitch: 0.6, roll: -0.2 },
			rightFoot: [4, 0, 1.4],
		},
	],
	hurt: [
		{
			hips: [-3, 0, -0.8],
			torso: { pitch: -0.26, yaw: -0.15 },
			head: { pitch: -0.3 },
			leftHand: [-3, 4, 4],
			leftHeld: { pitch: -0.4, roll: 0.6 },
			rightHand: [2, 3, 4],
			rightFoot: [-3, 0, 0],
		},
		{
			hips: [-2, 0, -2.6],
			torso: { pitch: 0.2, yaw: -0.2 },
			head: { pitch: 0.24 },
			leftHand: [-2, 1, -3],
			leftHeld: { pitch: 0.4, roll: 0.4 },
			rightHand: [1, 3, 3],
			rightFoot: [-3, 0, 0],
		},
	],
	work: [
		{
			hips: [0, 0, -4],
			torso: { pitch: 0.36, yaw: -0.1 },
			head: { pitch: 0.06 },
			leftHand: [5, -5, -4],
			leftHeld: { pitch: 1 },
			rightHand: [-3, -2, -2],
		},
		{
			hips: [0, 0, -4.6],
			torso: { pitch: 0.42, yaw: -0.14 },
			head: { pitch: 0.08 },
			leftHand: [8, -5, -7],
			leftHeld: { pitch: 1.2 },
			rightHand: [-3, -2, -2],
		},
	],
};
