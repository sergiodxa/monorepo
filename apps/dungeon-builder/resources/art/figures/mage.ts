/**
 * The mage: a pointed hat, a white beard down to the belt and a staff that holds a drop of éter.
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

/** The drop of éter on the staff when it flares, larger with `size`, and its rays. */
function flare(at: Vec, size: number): Volume[] {
	let [f, q, z] = at;
	let rays: Vec[] = [
		[size * 2.6, 0, 0],
		[-size * 1.2, 0, 0],
		[0, size * 2, 0],
		[0, -size * 2, 0],
		[0, 0, size * 2.2],
		[0, 0, -size * 1.6],
	];
	return [
		ball(at, [size, size, size], "ether*"),
		...rays.map((ray) => limb(at, [f + ray[0], q + ray[1], z + ray[2]], size * 0.5, 0.3, "ether*")),
	];
}

const BODY: Body = {
	waist: [0, 0, 18],
	torso: [
		ball([0, 0, 26.6], [5.6, 7.8, 4], "blue"),
		limb([0, 0, 24], [0, 0, 18], 5.2, 6.4, "blue"),
	],
	neck: [1, 0, 29],
	head: [
		ball([2.4, 0, 32], [4.8, 4.8, 4.9], "skin"),
		limb([7, 0, 31], [9.6, 0, 29.8], 1.4, 1.3, "skin"),
		limb([5.6, 0, 28.6], [8.4, 0, 17.6], 4, 1.2, "white"),
		limb([6.6, -2.8, 29.4], [6.6, 2.8, 29.4], 1.7, 1.7, "white"),
		ball([-1, 0, 31], [4.6, 5.6, 5], "white"),
		ball([1, 0, 35.8], [10.2, 10.2, 1.5], "blue"),
		limb([1, 0, 37], [-1, 0, 45], 5.6, 3.4, "blue"),
		limb([-1, 0, 45], [-5.5, 2, 51], 3.3, 1.9, "blue"),
		limb([-5.5, 2, 51], [-10, 3, 50], 1.9, 0.8, "blue"),
		ball([0.8, 0, 38], [6.2, 6.2, 1.5], "gold"),
		ball([6.9, 0.4, 38.4], [1.2, 1.7, 1.7], "ether*"),
	],
	face: [
		{ at: [6.8, 3, 31.8], rows: ["ww", ".o"], colors: FACE },
		{ at: [6.8, -1.8, 31.8], rows: ["ww", "o."], colors: FACE },
	],
	leftArm: {
		root: [0, 7.6, 26],
		joint: [0, 12, 20],
		end: [9.2, 11.4, 17],
		upper: { start: 2.9, end: 2.9, finish: "blue" },
		lower: { start: 3, end: 3.9, finish: "blue" },
		tip: hand("skin", 2.3),
	},
	rightArm: {
		root: [1, -7.6, 26],
		joint: [3, -12.4, 22],
		end: [7.4, -13, 25],
		upper: { start: 2.8, end: 3, finish: "blue" },
		lower: { start: 3, end: 3.6, finish: "blue" },
		tip: hand("skin", 2.4),
		held: [
			limb([0.6, 0, -23.5], [1, 0, 13], 1.15, 1.3, "wood"),
			limb([1, 0, 12], [-0.8, -3.4, 18], 1.2, 0.9, "wood"),
			limb([1, 0, 12], [2.6, 3.4, 18], 1.2, 0.9, "wood"),
			ball([1, 0, 18.4], [3, 3, 4.2], "ether*"),
		],
	},
	leftLeg: { ...SHOE, root: [0, 4, 14], joint: [2, 4, 8], end: [8, 4, 1.8] },
	rightLeg: { ...SHOE, root: [0, -4, 14], joint: [1, -4, 8], end: [2, -4, 1.8] },
	cloth: (sway) => [
		limb([0, 0, 22], [-sway * 0.5, sway * 0.8, 4.5], 5.2, 9.4, "blue", 0.3),
		limb([5, 1, 20], [8.6 - sway * 0.4, 1 + sway * 1.6, 4], 1.8, 2.7, "gold", 0.3),
		ball([0, 0, 17.6], [6.9, 7.5, 1.8], "leather"),
		ball([6.6, 1.4, 17], [1.4, 1.8, 1.8], "gold"),
	],
};

/** The mage and their stances: the staff walks along with them, and points when they cast. */
export const mage: Poses = {
	body: BODY,
	seed: 2,
	stand: [{}, { torso: { pitch: 0.03 }, head: { pitch: 0.05 }, leftHand: [0, 0.4, 0.8] }],
	walk: walk(BODY, {
		frames: 8,
		stride: 9.4,
		lift: 2.8,
		leftSwing: 4,
		rightSwing: 2,
		drop: 0,
		lean: 0.05,
		turn: 0.1,
	}).map((stance) => ({
		...stance,
		hips: [0, 0, Math.abs(stance.sway ?? 0) < 0.8 ? 1 : 0],
		rightHeld: { pitch: -0.05 },
	})),
	attack: [
		{
			torso: { pitch: -0.08, yaw: -0.25 },
			rightHand: [-5, 0, 5],
			rightHeld: { pitch: -0.35 },
			leftHand: [2, 0, 6],
		},
		{
			torso: { pitch: -0.14, yaw: -0.4 },
			head: { pitch: -0.08, yaw: 0.3 },
			rightHand: [-6, 0, 9],
			rightHeld: { pitch: -0.5 },
			leftHand: [4, 0, 10],
			extra: flare([-10, -6.6, 52], 3.4),
		},
		{
			torso: { pitch: 0.06, yaw: 0.05 },
			rightHand: [3, 1, 6],
			rightHeld: { pitch: 0.4 },
			leftHand: [2, 1, 8],
			extra: flare([20, -8, 48], 4),
		},
		{
			torso: { pitch: 0.18, yaw: 0.3 },
			head: { pitch: -0.12, yaw: -0.1 },
			rightHand: [6, 2, 3],
			rightHeld: { pitch: 0.75 },
			leftHand: [-4, 1, 5],
			extra: flare([33, 0.6, 36], 5),
		},
		{
			torso: { pitch: 0.16, yaw: 0.26 },
			head: { pitch: -0.1, yaw: -0.1 },
			rightHand: [6, 2, 3],
			rightHeld: { pitch: 0.75 },
			leftHand: [-4, 1, 4],
			extra: flare([33, 0, 36], 2.8),
		},
		{
			torso: { pitch: 0.06, yaw: 0.1 },
			rightHand: [2, 1, 1],
			rightHeld: { pitch: 0.3 },
			leftHand: [-1, 0, 2],
		},
	],
	hurt: [
		{
			hips: [-2, 0, 0],
			torso: { pitch: -0.26, yaw: 0.15 },
			head: { pitch: -0.25 },
			leftHand: [2, 3, 9],
			rightHand: [-3, -3, 3],
			rightHeld: { roll: -0.35 },
		},
		{
			hips: [-1, 0, -1],
			torso: { pitch: 0.24, yaw: 0.1 },
			head: { pitch: 0.2 },
			leftHand: [-1, -4, 3],
			rightHand: [-1, -2, -1],
			rightHeld: { pitch: 0.1, roll: -0.25 },
		},
	],
	work: [
		{
			torso: { pitch: 0.1 },
			head: { pitch: -0.08 },
			leftHand: [4, -5, 9],
			rightHand: [2, 0, 3],
			rightHeld: { pitch: 0.12 },
			extra: [ball([19, 5, 30], [2, 2, 2], "ether*")],
		},
		{
			torso: { pitch: 0.12 },
			head: { pitch: -0.1 },
			leftHand: [5, -5, 11],
			rightHand: [2, 0, 4],
			rightHeld: { pitch: 0.12 },
			extra: flare([20, 5, 33], 2.6),
		},
		{
			torso: { pitch: 0.12 },
			head: { pitch: -0.1 },
			leftHand: [5, -5, 10],
			rightHand: [2, 0, 4],
			rightHeld: { pitch: 0.12 },
			extra: [ball([20, 5, 32], [3, 3, 3], "ether*")],
		},
	],
};
