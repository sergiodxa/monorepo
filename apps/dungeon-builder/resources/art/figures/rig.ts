/**
 * How a figure takes a pose. A body is described once, standing, by its torso, head, arms and legs; a stance
 * says how far each part moves from there, and the rig bends the elbows and knees to reach. Every pose of
 * every figure is a list of stances over the same body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Build, Finish, Mark, Vec, Volume } from "../volume";

import { cos, sin } from "../numbers";
import {
	add,
	ball,
	between,
	dot,
	limb,
	move,
	moveBuild,
	rotation,
	scale,
	shifted,
	subtract,
} from "../volume";

/** An arm or a leg: two segments that meet at a joint, with what is at its end placed around the origin. */
export interface Member {
	root: Vec;
	/** The elbow or the knee while standing, which is also the side it always bends to. */
	joint: Vec;
	/** The palm of a hand, or the ankle of a foot. */
	end: Vec;
	/** Radius at the root, at the joint and at the end; null for a leg hidden under a robe. */
	upper: { start: number; end: number; finish: Finish } | null;
	lower: { start: number; end: number; finish: Finish } | null;
	/** The hand, or the shoe, around its end. */
	tip: Volume[];
	/** What the hand holds, around the palm. It turns with the stance. */
	held?: Volume[];
	/** Extra volumes over the joint, such as a knee guard. */
	guard?: Volume[];
}

/** A figure while it stands still, looking at +f with its feet around the origin. */
export interface Body {
	/** Where the torso leans from. */
	waist: Vec;
	torso: Volume[];
	/** Where the head turns from. */
	neck: Vec;
	head: Volume[];
	face: Mark[];
	leftArm: Member;
	rightArm: Member;
	leftLeg: Member;
	rightLeg: Member;
	/** Cloth that hangs from the waist to the ground and swings by `sway`, from -1 back to 1 ahead. */
	cloth?: (sway: number) => Volume[];
}

/** Angles in radians: how much something leans ahead, turns to its left and leans to its left. */
export interface Lean {
	pitch?: number;
	yaw?: number;
	roll?: number;
}

/** How far each part of a body is from its place while standing. Whatever is left out stays there. */
export interface Stance {
	/** The whole body above the feet. */
	hips?: Vec;
	torso?: Lean;
	head?: Lean;
	/** Hands move together with the torso; feet do not. */
	leftHand?: Vec;
	rightHand?: Vec;
	leftHeld?: Lean;
	rightHeld?: Lean;
	leftFoot?: Vec;
	rightFoot?: Vec;
	sway?: number;
	/** Volumes that only exist in this moment, such as a spark; around the origin of the figure. */
	extra?: Volume[];
}

const REST: Vec = [0, 0, 0];

function length(a: Vec): number {
	return Math.sqrt(dot(a, a));
}

/** Finds the joint between a root and an end that keeps both segments their length, or halfway if too far. */
function bend(member: Member, root: Vec, end: Vec): Vec {
	let upper = length(subtract(member.joint, member.root));
	let lower = length(subtract(member.end, member.joint));
	let reach = subtract(end, root);
	let far = Math.max(length(reach), 1e-6);
	let along = (upper * upper - lower * lower + far * far) / (2 * far);
	let ahead = scale(reach, 1 / far);
	let restReach = subtract(member.end, member.root);
	let restAhead = scale(restReach, 1 / Math.max(length(restReach), 1e-6));
	let out = subtract(member.joint, member.root);
	out = subtract(out, scale(restAhead, dot(out, restAhead)));
	out = subtract(out, scale(ahead, dot(out, ahead)));
	let height = Math.sqrt(Math.max(0, upper * upper - along * along));
	if (height === 0 || length(out) < 1e-6) return between(root, end, upper / (upper + lower));
	return add(add(root, scale(ahead, along)), scale(out, height / length(out)));
}

/** Builds an arm or a leg reaching for a place. */
function reach(member: Member, root: Vec, end: Vec, held: Lean = {}): Volume[] {
	let joint = bend(member, root, end);
	let { upper, lower, tip, guard = [] } = member;
	let turn = rotation(held.pitch ?? 0, held.yaw ?? 0, held.roll ?? 0);
	return [
		...(upper === null ? [] : [limb(root, joint, upper.start, upper.end, upper.finish)]),
		...(lower === null ? [] : [limb(joint, end, lower.start, lower.end, lower.finish)]),
		...shifted(guard, joint),
		...move([...tip, ...(member.held ?? [])], turn, REST, end),
	];
}

/**
 * The build of a body in a stance.
 *
 * @param look How far the head turns to its left on top of the stance, so a face shows more to the camera.
 */
export function pose(body: Body, stance: Stance = {}, look = 0): Build {
	let hips = stance.hips ?? REST;
	let { torso = {}, head = {} } = stance;
	let skull = moveBuild(
		{ volumes: body.head, marks: body.face },
		rotation(head.pitch ?? 0, (head.yaw ?? 0) + look, head.roll ?? 0),
		body.neck,
	);
	let arm = (member: Member, by: Vec = REST, held?: Lean) =>
		reach(member, member.root, add(member.end, by), held);
	let upper = moveBuild(
		{
			volumes: [
				...body.torso,
				...skull.volumes,
				...arm(body.leftArm, stance.leftHand, stance.leftHeld),
				...arm(body.rightArm, stance.rightHand, stance.rightHeld),
			],
			marks: skull.marks,
		},
		rotation(torso.pitch ?? 0, torso.yaw ?? 0, torso.roll ?? 0),
		body.waist,
		hips,
	);
	let leg = (member: Member, by: Vec = REST) =>
		reach(member, add(member.root, hips), add(member.end, by));
	return {
		volumes: [
			...upper.volumes,
			...leg(body.leftLeg, stance.leftFoot),
			...leg(body.rightLeg, stance.rightFoot),
			...shifted(body.cloth?.(stance.sway ?? 0) ?? [], hips),
			...(stance.extra ?? []),
		],
		marks: upper.marks,
	};
}

/** The size of a walk. */
export interface Gait {
	frames: number;
	/** How far a foot goes ahead of the body and behind it. */
	stride: number;
	/** How high a foot is lifted. */
	lift: number;
	/** How far each hand swings, against the foot of its side. */
	leftSwing: number;
	rightSwing: number;
	/** How far the body drops when the feet are apart. */
	drop: number;
	/** How much it leans ahead, and how much its shoulders turn, in radians. */
	lean: number;
	turn: number;
}

/** The stances of one full walk, two steps. */
export function walk(body: Body, gait: Gait): Stance[] {
	return Array.from({ length: gait.frames }, (_, frame) => {
		let phase = (frame / gait.frames) * Math.PI * 2;
		let ahead = cos(phase);
		let up = sin(phase);
		let foot = (member: Member, side: 1 | -1): Vec => [
			side * ahead * gait.stride - member.end[0],
			0,
			gait.lift * Math.max(0, -side * up),
		];
		let hand = (swing: number): Vec => [swing * ahead, 0, Math.abs(swing * ahead) * 0.15];
		return {
			hips: [0, 0, -gait.drop * Math.abs(ahead)],
			torso: { pitch: gait.lean, yaw: -gait.turn * ahead, roll: 0.03 * up },
			head: { pitch: -gait.lean * 0.6, yaw: gait.turn * ahead },
			leftFoot: foot(body.leftLeg, 1),
			rightFoot: foot(body.rightLeg, -1),
			leftHand: hand(-gait.leftSwing),
			rightHand: hand(gait.rightSwing),
			sway: ahead,
		};
	});
}

/** A closed hand with three fingers. */
export function hand(finish: Finish, size = 3.2): Volume[] {
	return [
		ball([0, 0, 0], [size, size, size], finish),
		...[-size * 0.6, size * 0.1, size * 0.75].map((q) =>
			limb([size * 0.6, q, -size * 0.2], [size, q, -size * 0.8], 1.25, 1.05, finish),
		),
	];
}

/** A bare foot with three toes, around its ankle at `height`. */
export function foot(finish: Finish, size: number, claws: Finish, height: number): Volume[] {
	let toes = [-size * 0.75, 0, size * 0.75];
	return shifted(
		[
			ball([1.5, 0, 2.4], [size * 1.25, size, 2.5], finish),
			...toes.map((q) => ball([1.5 + size * 1.25, q, 1.5], [1.9, 1.45, 1.6], finish)),
			...toes.map((q) => ball([3 + size * 1.25, q, 1.2], [1, 0.9, 1], claws)),
		],
		[0, 0, -height],
	);
}

/** The colors the marks of a face are written with. */
export const FACE = {
	o: "0c0814",
	w: "fffcec",
	y: "ffe850",
	r: "e84020",
	m: "581828",
	c: "8cf4dc",
};
