/**
 * The troll: twice the goblin, all shoulders and arms, slow, with a spiked trunk for a club.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../volume";

import type { Poses } from "./poses";
import type { Body } from "./rig";

import { FACE, foot, hand, walk } from "./rig";

const BODY: Body = {
	waist: [0, 0, 20],
	torso: [
		ball([0, 0, 20], [9.4, 10.4, 6.4], "mauve"),
		limb([8, 1, 19], [10.4, 1.4, 9.6], 4, 2.6, "mauve"),
		limb([-5, 0, 19], [-8, 0, 11], 5, 3, "mauve"),
		ball([3.4, 0, 26.4], [9.4, 9.8, 8.4], "troll"),
		ball([-1, 0, 34], [10.4, 13.4, 9.4], "troll"),
		ball([6.4, 5, 34.4], [5, 5.8, 4.6], "troll"),
		ball([6.4, -5, 34.4], [5, 5.8, 4.6], "troll"),
		ball([0, 0, 21.6], [10.4, 11, 1.9], "leather"),
		ball([10.4, 1, 21.8], [1.9, 2.9, 2.7], "bone"),
		ball([-1, 15, 37.4], [6.6, 6, 6.4], "troll"),
		ball([-1, -15, 37.4], [6.6, 6, 6.4], "troll"),
	],
	neck: [6, 0, 42],
	head: [
		ball([12.1, 0, 46.6], [6.8, 6.8, 6.8], "troll"),
		ball([15.9, 0, 42], [5, 6.2, 3.9], "troll"),
		limb([17.1, -5, 49.4], [18.1, 0, 48.4], 2, 2, "troll"),
		limb([17.1, 5, 49.4], [18.1, 0, 48.4], 2, 2, "troll"),
		limb([18.5, 0, 47], [21.5, 0, 44.8], 2.2, 2.3, "troll"),
		limb([10.5, 6.4, 47], [6.5, 13, 50], 2.3, 0.6, "troll"),
		limb([10.5, -6.4, 47], [6.5, -13, 50], 2.3, 0.6, "troll"),
		limb([19.5, 3.8, 41.4], [20.5, 4.2, 45], 1.3, 0.6, "bone"),
		limb([19.5, -3.8, 41.4], [20.5, -4.2, 45], 1.3, 0.6, "bone"),
		limb([10.5, 0, 52], [6.5, 0, 58], 3.4, 0.8, "mauve"),
		limb([7.5, 2.6, 51.6], [2.5, 4, 56.4], 3, 0.8, "mauve"),
		limb([6.5, -2, 51.6], [1.5, -3, 56.6], 3, 0.8, "mauve"),
		limb([4.5, 0, 50], [-3.5, 0, 51], 3.6, 0.9, "mauve"),
	],
	face: [
		{ at: [18.4, 3.6, 47.6], rows: ["oyr"], colors: FACE },
		{ at: [18.4, -1.6, 47.6], rows: ["ryo"], colors: FACE },
		{ at: [20.4, 2.6, 41.4], rows: ["ooooo"], colors: FACE },
	],
	leftArm: {
		root: [-1, 16.8, 35],
		joint: [-1, 20.8, 26],
		end: [7.4, 20.4, 13.6],
		upper: { start: 4.2, end: 3.5, finish: "troll" },
		lower: { start: 3.7, end: 4.2, finish: "troll" },
		tip: hand("troll", 4.6),
	},
	rightArm: {
		root: [1, -16.4, 35],
		joint: [4, -22, 27],
		end: [14, -19, 29],
		upper: { start: 5, end: 4.4, finish: "troll" },
		lower: { start: 4.6, end: 4.8, finish: "troll" },
		tip: hand("troll", 4.4),
		held: [
			limb([0, 0, -5], [0.4, -0.2, 6], 2, 2.6, "wood"),
			limb([0.4, -0.2, 6], [1, -0.6, 23], 3.6, 6, "wood"),
			limb([5.6, 1.4, 20], [8.6, 2.4, 22], 1.5, 0.5, "bone"),
			limb([2.6, 4.8, 23], [3.6, 7.8, 25], 1.5, 0.5, "bone"),
			limb([5, 0.4, 12], [8, 1.4, 13], 1.5, 0.5, "bone"),
			limb([2.2, 3.8, 15], [3.6, 6.8, 16], 1.5, 0.5, "bone"),
		],
	},
	leftLeg: {
		root: [0, 6, 19],
		joint: [5, 8, 11.4],
		end: [4.5, 9, 6],
		upper: { start: 5.6, end: 4.6, finish: "troll" },
		lower: { start: 4.6, end: 4.3, finish: "troll" },
		tip: foot("troll", 4.6, "bone", 6),
	},
	rightLeg: {
		root: [0, -6, 19],
		joint: [1.4, -7.6, 11.4],
		end: [-4.5, -8, 6],
		upper: { start: 5.6, end: 4.6, finish: "troll" },
		lower: { start: 4.6, end: 4.3, finish: "troll" },
		tip: foot("troll", 4.6, "bone", 6),
	},
};

/** The troll and its stances: everything it does takes its whole weight. */
export const troll: Poses = {
	body: BODY,
	seed: 7,
	stand: [
		{},
		{
			hips: [0, 0, -1],
			torso: { pitch: 0.03 },
			leftHand: [0, 0.6, 0],
			rightHand: [0, 0, 0.8],
			head: { pitch: 0.05 },
		},
	],
	walk: walk(BODY, {
		frames: 8,
		stride: 8,
		lift: 5,
		leftSwing: 6,
		rightSwing: 2.4,
		drop: 1.8,
		lean: 0.08,
		turn: 0.14,
	}),
	attack: [
		{
			hips: [-2, 0, -1],
			torso: { pitch: -0.08, yaw: -0.25 },
			rightHand: [-10, -1, 10],
			rightHeld: { pitch: -0.5 },
		},
		{
			hips: [-3.5, 0, -2],
			torso: { pitch: -0.2, yaw: -0.4 },
			rightHand: [-14, 1, 16],
			rightHeld: { pitch: -0.9 },
			leftHand: [5, 0, 8],
		},
		{
			hips: [2, 0, 0],
			torso: { pitch: 0.12, yaw: 0.15 },
			rightHand: [2, 4, 10],
			rightHeld: { pitch: 0.7 },
			leftFoot: [4, 0, 4],
			leftHand: [-4, 0, 2],
		},
		{
			hips: [5, 0, -3.5],
			torso: { pitch: 0.42, yaw: 0.4 },
			head: { pitch: -0.3 },
			rightHand: [6, 7, -7],
			rightHeld: { pitch: 1.2 },
			leftFoot: [7, 0, 0],
			leftHand: [-8, 0, 4],
		},
		{
			hips: [4.6, 0, -4],
			torso: { pitch: 0.4, yaw: 0.36 },
			head: { pitch: -0.3 },
			rightHand: [7, 7, -8],
			rightHeld: { pitch: 1.28 },
			leftFoot: [7, 0, 0],
			leftHand: [-7, 0, 3],
		},
		{
			hips: [2, 0, -2],
			torso: { pitch: 0.16, yaw: 0.1 },
			rightHand: [0, 3, 0],
			rightHeld: { pitch: 0.8 },
			leftFoot: [3, 0, 1],
		},
	],
	hurt: [
		{
			hips: [-3, 0, -1],
			torso: { pitch: -0.24, yaw: 0.2 },
			head: { pitch: -0.4 },
			leftHand: [2, 3, 12],
			rightHand: [-5, -4, 2],
			rightHeld: { pitch: -0.3, roll: -0.5 },
			rightFoot: [-4, 0, 0],
		},
		{
			hips: [-2, 0, -3],
			torso: { pitch: 0.16, yaw: 0.2 },
			head: { pitch: 0.3 },
			leftHand: [2, -4, 8],
			rightHand: [-3, -2, -3],
			rightHeld: { roll: -0.4 },
			rightFoot: [-4, 0, 0],
		},
	],
	work: [
		{
			hips: [0, 0, -4],
			torso: { pitch: 0.3 },
			head: { pitch: 0.1 },
			leftHand: [8, -8, 0],
			rightHand: [0, 0, -5],
			rightHeld: { pitch: -0.3, roll: -0.4 },
		},
		{
			hips: [0, 0, -4.6],
			torso: { pitch: 0.36, yaw: 0.1 },
			head: { pitch: 0.12, roll: 0.06 },
			leftHand: [6, -11, 5],
			rightHand: [0, 0, -5],
			rightHeld: { pitch: -0.3, roll: -0.4 },
		},
	],
};
