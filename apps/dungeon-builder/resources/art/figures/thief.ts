/**
 * The thief: crouched under a hood and a dark cloak with a knife in each hand. Only the eyes and the blades
 * catch the light, because a thief does not want to be seen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Volume } from "../volume";

import { ball, limb } from "../volume";

import type { Poses } from "./poses";
import type { Body, Member } from "./rig";

import { FACE, hand, walk } from "./rig";

const LEG: Pick<Member, "upper" | "lower" | "tip"> = {
	upper: { start: 3.3, end: 2.6, finish: "dark" },
	lower: { start: 2.5, end: 2.4, finish: "leather" },
	tip: [ball([2, 0, -1.4], [4.3, 2.6, 2.4], "leather")],
};

/** A knife along its blade, from the palm to the tip. */
function knife(tip: readonly [number, number, number]): Volume[] {
	let [f, q, z] = tip;
	return [
		limb([f * 0.08, q * 0.08, z * 0.08], [f * 0.82, q * 0.82, z * 0.82], 1.3, 1.2, "steel"),
		limb([f * 0.82, q * 0.82, z * 0.82], [f, q, z], 1.1, 0.3, "steel"),
	];
}

const BODY: Body = {
	waist: [0, 0, 14],
	torso: [
		ball([0, 0, 15.4], [5.4, 5.8, 4], "dark"),
		limb([0, 0, 16], [3.4, 0, 23], 5, 5.7, "dark"),
		limb([4.4, -5, 25], [5, 5, 15.6], 1.5, 1.5, "leather"),
		ball([0, 0, 15], [5.9, 6.3, 1.5], "leather"),
		ball([4.6, 4.6, 14], [2.2, 2.2, 2.6], "leather"),
		ball([6, 0, 14.8], [1.3, 1.7, 1.5], "gold"),
		limb([0, 0, 24], [-5.4, 0, 14], 5.4, 6.8, "cloak"),
		ball([1.4, 0, 25], [6.6, 6.8, 2], "red"),
		limb([-4, 2, 25], [-7.4, 4.4, 19], 1.7, 1.2, "red"),
	],
	neck: [4, 0, 25],
	head: [
		ball([6.6, 0, 29], [4.4, 4.4, 4.6], "dark"),
		ball([4.6, 0, 30.4], [6.1, 6.2, 6.2], "hood"),
		limb([3, 0, 34], [-3.6, 0, 35.4], 3.6, 1.2, "hood"),
		ball([9, 0, 28.6], [3, 4, 3.9], "dark"),
		limb([8, -4, 26], [8, 4, 26], 2.2, 2.2, "red"),
		limb([9.6, -3.6, 31.8], [9.6, 3.6, 31.8], 1.5, 1.5, "hood"),
	],
	face: [
		{ at: [11, 2.6, 29.3], rows: ["wy"], colors: FACE },
		{ at: [11, -1.5, 29.3], rows: ["wy"], colors: FACE },
	],
	leftArm: {
		root: [3, 7, 24],
		joint: [3, 11.6, 18.6],
		end: [10.2, 11.4, 16],
		upper: { start: 2.6, end: 2.2, finish: "dark" },
		lower: { start: 2.3, end: 2.5, finish: "leather" },
		tip: hand("leather", 2.4),
		held: knife([11.8, 0.7, -1.7]),
	},
	rightArm: {
		root: [4, -7, 24],
		joint: [8.4, -10, 21],
		end: [13, -8.2, 26],
		upper: { start: 2.6, end: 2.2, finish: "dark" },
		lower: { start: 2.3, end: 2.4, finish: "leather" },
		tip: hand("leather", 2.4),
		held: knife([4, 0.2, 12]),
	},
	leftLeg: { ...LEG, root: [-1, 3.6, 14], joint: [6, 6.4, 9], end: [6.4, 6, 3.6] },
	rightLeg: { ...LEG, root: [-1, -3, 14], joint: [1, -5.6, 8.6], end: [-6.6, -5, 3.6] },
	cloth: (sway) => [
		limb([-5.4, 3, 14], [-8.4 - sway, 5.4 + sway, 5], 5, 3.6, "cloak", 3),
		limb([-5.4, -3, 14], [-8.4 + sway, -5.4 + sway, 5], 5, 3.6, "cloak", 4),
		limb([-6, 0, 14], [-10 - sway * 0.6, sway * 1.4, 4], 5.4, 3.4, "cloak", 2),
	],
};

/** The thief and their stances: long low steps, two quick stabs, and fingers busy on a lock. */
export const thief: Poses = {
	body: BODY,
	seed: 3,
	stand: [{}, { hips: [0, 0, -0.9], head: { yaw: 0.14 }, leftHand: [0, 0.4, 0.4], sway: 0.4 }],
	walk: walk(BODY, {
		frames: 6,
		stride: 7,
		lift: 3.4,
		leftSwing: 4,
		rightSwing: 3,
		drop: 1.4,
		lean: 0.12,
		turn: 0.14,
	}),
	attack: [
		{
			hips: [-2, 0, -1],
			torso: { pitch: -0.04, yaw: 0.35 },
			head: { yaw: -0.25 },
			leftHand: [-7, 0, 3],
			rightHand: [1, 2, 1],
		},
		{
			hips: [4, 0, -1.4],
			torso: { pitch: 0.2, yaw: -0.4 },
			head: { yaw: 0.3 },
			leftHand: [9, -4, 4],
			rightHand: [-7, 0, 2],
			rightFoot: [6, 0, 1],
			sway: 1,
		},
		{
			hips: [4.4, 0, -1.6],
			torso: { pitch: 0.22, yaw: -0.46 },
			head: { yaw: 0.3 },
			leftHand: [10, -4, 3],
			rightHand: [-8, 0, 3],
			rightFoot: [7, 0, 0],
			sway: 1,
		},
		{
			hips: [4, 0, -0.6],
			torso: { pitch: 0.1, yaw: 0.1 },
			leftHand: [-1, 0, 1],
			rightHand: [-4, 0, 7],
			rightHeld: { pitch: -0.4 },
			rightFoot: [6, 0, 0],
		},
		{
			hips: [5, 0, -2],
			torso: { pitch: 0.32, yaw: 0.45 },
			head: { pitch: -0.2, yaw: -0.3 },
			leftHand: [-7, 1, 2],
			rightHand: [8, 5, -3],
			rightHeld: { pitch: 1.3 },
			rightFoot: [6, 0, 0],
			sway: 1,
		},
		{
			hips: [2, 0, -1],
			torso: { pitch: 0.12, yaw: 0.2 },
			leftHand: [-3, 0, 1],
			rightHand: [3, 2, -1],
			rightHeld: { pitch: 0.6 },
			rightFoot: [3, 0, 1],
		},
	],
	hurt: [
		{
			hips: [-3, 0, 0],
			torso: { pitch: -0.36, yaw: 0.2 },
			head: { pitch: -0.3 },
			leftHand: [-2, 4, 8],
			leftHeld: { pitch: -0.8 },
			rightHand: [-4, -4, 4],
			sway: 1,
		},
		{
			hips: [-2, 0, -2.6],
			torso: { pitch: 0.12, yaw: 0.2 },
			head: { pitch: 0.24 },
			leftHand: [-2, -4, 5],
			leftHeld: { pitch: -0.4 },
			rightHand: [-3, -1, -3],
		},
	],
	work: [
		{
			hips: [0, 0, -3],
			torso: { pitch: 0.34 },
			head: { pitch: 0.1 },
			leftHand: [2, -5, 1],
			leftHeld: { pitch: 0.4 },
			rightHand: [0, 4, -8],
			rightHeld: { pitch: 1.5 },
		},
		{
			hips: [0, 0, -3],
			torso: { pitch: 0.36, yaw: 0.05 },
			head: { pitch: 0.12 },
			leftHand: [4, -6, 0],
			leftHeld: { pitch: 0.6, yaw: -0.3 },
			rightHand: [-2, 4, -7],
			rightHeld: { pitch: 1.3 },
		},
		{
			hips: [0, 0, -3.4],
			torso: { pitch: 0.38 },
			head: { pitch: 0.12, roll: 0.12 },
			leftHand: [2, -6, 2],
			leftHeld: { pitch: 0.4, yaw: 0.2 },
			rightHand: [1, 5, -9],
			rightHeld: { pitch: 1.6 },
		},
	],
};
