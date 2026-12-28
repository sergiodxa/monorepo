/**
 * The goblin: small, long-eared and bent over its big hands, with a studded club always raised.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../volume";

import type { Poses } from "./poses";
import type { Body } from "./rig";

import { FACE, foot, hand, walk } from "./rig";

const BODY: Body = {
	waist: [0, 0, 11],
	torso: [
		ball([0, 0, 14], [6, 6.2, 6.4], "green"),
		ball([-0.5, 0, 10.6], [6.5, 6.8, 3.6], "leather"),
		limb([5.4, 1, 10], [6.4, 1.4, 5.4], 2.4, 1.4, "leather"),
		ball([-1.5, 0, 18.5], [5, 7, 3.6], "leather"),
	],
	neck: [2, 0, 20],
	head: [
		ball([4, 0, 24.5], [6.8, 7.2, 6.2], "green"),
		ball([7, 0, 21.4], [4.6, 5.2, 3], "green"),
		limb([9.6, 0, 25], [13.6, 0, 22.8], 1.9, 1.5, "green"),
		limb([7, -4.6, 27.2], [9.4, 0, 26], 1.6, 1.6, "green"),
		limb([7, 4.6, 27.2], [9.4, 0, 26], 1.6, 1.6, "green"),
		limb([2, 6, 25], [-1.5, 16.5, 28.5], 2.7, 0.6, "green"),
		limb([2, -6, 25], [-1.5, -16.5, 28.5], 2.7, 0.6, "green"),
	],
	face: [
		{ at: [9.6, 3.4, 25.2], rows: ["oo.", "oyr"], colors: FACE },
		{ at: [10.2, -1.4, 25.2], rows: [".oo", "ryo"], colors: FACE },
		{ at: [11, 2.2, 20.6], rows: ["wmmmw", ".www."], colors: FACE },
	],
	leftArm: {
		root: [-1, 7, 18.5],
		joint: [-1, 11.4, 13],
		end: [6.4, 11.6, 9.4],
		upper: { start: 2.7, end: 2.2, finish: "green" },
		lower: { start: 2.4, end: 2.6, finish: "green" },
		tip: hand("green", 2.9),
	},
	rightArm: {
		root: [0, -7, 18.5],
		joint: [4, -10.5, 15.5],
		end: [8, -13.4, 20],
		upper: { start: 2.6, end: 2.2, finish: "green" },
		lower: { start: 2.2, end: 2.3, finish: "green" },
		tip: hand("green", 2.7),
		held: [
			limb([-0.4, 0.2, -3], [0.4, -1.6, 4], 1.3, 1.6, "wood"),
			limb([0.4, -1.6, 4], [0.6, -4.6, 14], 2.4, 4, "wood"),
			ball([4.4, -3.6, 12], [1.1, 1.1, 1.1], "steel"),
			ball([1.6, 0, 12.6], [1.1, 1.1, 1.1], "steel"),
			ball([3.4, -2.2, 7], [1.1, 1.1, 1.1], "steel"),
		],
	},
	leftLeg: {
		root: [-1, 4, 11],
		joint: [2.4, 5.4, 7],
		end: [2.4, 6.4, 3.5],
		upper: { start: 3, end: 2.7, finish: "green" },
		lower: { start: 2.7, end: 2.3, finish: "green" },
		tip: foot("green", 2.9, "bone", 3.5),
	},
	rightLeg: {
		root: [-1, -3.5, 11],
		joint: [1, -5, 7],
		end: [-1.6, -6, 3.5],
		upper: { start: 3, end: 2.7, finish: "green" },
		lower: { start: 2.7, end: 2.3, finish: "green" },
		tip: foot("green", 2.9, "bone", 3.5),
	},
};

/** The goblin and its stances: it hops into a downward blow, and rummages with both hands. */
export const goblin: Poses = {
	body: BODY,
	seed: 5,
	stand: [
		{},
		{ hips: [0, 0, -0.9], leftHand: [0, 0.6, 0.2], rightHand: [0, 0, 0.6], head: { roll: 0.06 } },
	],
	walk: walk(BODY, {
		frames: 6,
		stride: 5.6,
		lift: 3.8,
		leftSwing: 5,
		rightSwing: 1.6,
		drop: 1.2,
		lean: 0.1,
		turn: 0.16,
	}),
	attack: [
		{
			hips: [-1.5, 0, -1],
			torso: { pitch: -0.1, yaw: -0.3 },
			rightHand: [-5, 1, 7],
			rightHeld: { pitch: -0.6 },
		},
		{
			hips: [-2.5, 0, -1.6],
			torso: { pitch: -0.22, yaw: -0.5 },
			rightHand: [-7, 2, 9],
			rightHeld: { pitch: -1 },
			leftHand: [3, 0, 6],
		},
		{
			hips: [3, 0, 1.5],
			torso: { pitch: 0.15, yaw: 0.2 },
			rightHand: [4, 3, 5],
			rightHeld: { pitch: 0.7 },
			leftFoot: [4, 0, 2.5],
			leftHand: [-4, 1, 2],
		},
		{
			hips: [4.5, 0, -2],
			torso: { pitch: 0.42, yaw: 0.5 },
			head: { pitch: -0.3 },
			rightHand: [6, 5, -5],
			rightHeld: { pitch: 1.4 },
			leftFoot: [6, 0, 0],
			leftHand: [-7, 1, 3],
		},
		{
			hips: [4, 0, -2.4],
			torso: { pitch: 0.4, yaw: 0.45 },
			head: { pitch: -0.3 },
			rightHand: [5, 5, -6],
			rightHeld: { pitch: 1.5 },
			leftFoot: [6, 0, 0],
			leftHand: [-6, 1, 2],
		},
		{
			hips: [1.5, 0, -1],
			torso: { pitch: 0.15, yaw: 0.1 },
			rightHand: [2, 2, 0],
			rightHeld: { pitch: 0.8 },
			leftFoot: [3, 0, 1],
		},
	],
	hurt: [
		{
			hips: [-3, 0, -1],
			torso: { pitch: -0.35, yaw: 0.2 },
			head: { pitch: -0.35 },
			leftHand: [1, 3, 9],
			rightHand: [-3, -4, 3],
			rightHeld: { pitch: -0.5, roll: -0.7 },
			rightFoot: [-3, 0, 0],
		},
		{
			hips: [-2, 0, -2.2],
			torso: { pitch: 0.2, yaw: 0.25 },
			head: { pitch: 0.25 },
			leftHand: [0, -3, 5],
			rightHand: [-2, -2, -2],
			rightHeld: { roll: -0.5 },
			rightFoot: [-3, 0, 0],
		},
	],
	work: [
		{
			hips: [0, 0, -3],
			torso: { pitch: 0.4 },
			head: { pitch: 0.1 },
			leftHand: [4, -5, 1],
			rightHand: [1, 1, -4],
			rightHeld: { pitch: -0.4, roll: -0.5 },
		},
		{
			hips: [0, 0, -3.4],
			torso: { pitch: 0.46, yaw: 0.12 },
			head: { pitch: 0.1, roll: 0.08 },
			leftHand: [3, -7, 4],
			rightHand: [1, 1, -4],
			rightHeld: { pitch: -0.4, roll: -0.5 },
		},
	],
};
