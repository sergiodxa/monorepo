/**
 * The volumes every figure and piece is built from: balls, boxes and limbs in a space where +f is ahead, +q
 * is to the left and +z is up, one unit for each art pixel. A build is moved as a whole or by its parts, so a
 * pose is only a set of moves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material } from "./colors";

import { cos, sin } from "./numbers";

/** A place or a size along the three axes: ahead, left and up. */
export type Vec = readonly [f: number, q: number, z: number];

/** A rotation, row by row. */
export type Turn = readonly [Vec, Vec, Vec];

/** A material, with `*` after it when it shines and so never shows its darkest tone. */
export type Finish = Material | `${Material}*`;

/** An ellipsoid. */
interface Ball {
	shape: "ball";
	center: Vec;
	radii: Vec;
	turn: Turn;
	finish: Finish;
}

/** A box with rounded edges; `half` measures from its center to each side. */
interface Box {
	shape: "box";
	center: Vec;
	half: Vec;
	round: number;
	turn: Turn;
	finish: Finish;
}

/** A cylinder that stands up until it is turned; `half` measures from its center to its top. */
interface Drum {
	shape: "drum";
	center: Vec;
	radius: number;
	half: number;
	turn: Turn;
	finish: Finish;
}

/** A capsule whose two ends may differ in size; `floor` cuts it flat at that height, as a robe on the ground. */
interface Limb {
	shape: "limb";
	from: Vec;
	to: Vec;
	start: number;
	end: number;
	floor: number | null;
	finish: Finish;
}

export type Volume = Ball | Box | Drum | Limb;

/** Pixels placed by hand over the volumes, for what light alone cannot say, such as eyes and mouths. */
export interface Mark {
	/** Where its first pixel goes. */
	at: Vec;
	/** One text for each row and one letter for each pixel; a dot leaves what is under it. */
	rows: readonly string[];
	/** Hidden unless this side of the figure looks at the camera. */
	colors: Readonly<Record<string, string>>;
}

/** Volumes and the marks that go with them. */
export interface Build {
	volumes: Volume[];
	marks: Mark[];
}

const STILL: Turn = [
	[1, 0, 0],
	[0, 1, 0],
	[0, 0, 1],
];

export function ball(center: Vec, radii: Vec, finish: Finish): Volume {
	return { shape: "ball", center, radii, turn: STILL, finish };
}

export function box(center: Vec, half: Vec, finish: Finish, round = 0.6): Volume {
	return { shape: "box", center, half, round, turn: STILL, finish };
}

export function drum(center: Vec, radius: number, half: number, finish: Finish): Volume {
	return { shape: "drum", center, radius, half, turn: STILL, finish };
}

export function limb(
	from: Vec,
	to: Vec,
	start: number,
	end: number,
	finish: Finish,
	floor: number | null = null,
): Volume {
	return { shape: "limb", from, to, start, end, finish, floor };
}

export function add(a: Vec, b: Vec): Vec {
	return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function subtract(a: Vec, b: Vec): Vec {
	return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale(a: Vec, by: number): Vec {
	return [a[0] * by, a[1] * by, a[2] * by];
}

export function dot(a: Vec, b: Vec): number {
	return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** The place between two others, from `a` at 0 to `b` at 1. */
export function between(a: Vec, b: Vec, at: number): Vec {
	return add(a, scale(subtract(b, a), at));
}

/** Turns a place around the origin. */
export function turned(turn: Turn, at: Vec): Vec {
	return [dot(turn[0], at), dot(turn[1], at), dot(turn[2], at)];
}

function compose(a: Turn, b: Turn): Turn {
	let column = (index: 0 | 1 | 2): Vec => [b[0][index], b[1][index], b[2][index]];
	let row = (of: Vec): Vec => [dot(of, column(0)), dot(of, column(1)), dot(of, column(2))];
	return [row(a[0]), row(a[1]), row(a[2])];
}

/**
 * A rotation by three angles in radians, applied roll first and yaw last.
 *
 * @param pitch Leans what is up toward +f.
 * @param yaw Carries what is ahead toward +q.
 * @param roll Leans what is up toward +q.
 */
export function rotation(pitch: number, yaw = 0, roll = 0): Turn {
	let [cp, sp, cy, sy] = [cos(pitch), sin(pitch), cos(yaw), sin(yaw)];
	let [cr, sr] = [cos(roll), sin(roll)];
	return compose(
		[
			[cy, -sy, 0],
			[sy, cy, 0],
			[0, 0, 1],
		],
		compose(
			[
				[cp, 0, sp],
				[0, 1, 0],
				[-sp, 0, cp],
			],
			[
				[1, 0, 0],
				[0, cr, sr],
				[0, -sr, cr],
			],
		),
	);
}

/** Turns a volume around a pivot and then carries it by `shift`. */
function moveVolume(volume: Volume, turn: Turn, pivot: Vec, shift: Vec): Volume {
	let place = (at: Vec): Vec => add(add(turned(turn, subtract(at, pivot)), pivot), shift);
	if (volume.shape === "limb") return { ...volume, from: place(volume.from), to: place(volume.to) };
	return { ...volume, center: place(volume.center), turn: compose(turn, volume.turn) };
}

/** Turns volumes around a pivot and then carries them by `shift`. */
export function move(volumes: Volume[], turn: Turn, pivot: Vec, shift: Vec = [0, 0, 0]): Volume[] {
	return volumes.map((volume) => moveVolume(volume, turn, pivot, shift));
}

/** Turns a whole build, marks included, around a pivot and then carries it by `shift`. */
export function moveBuild(build: Build, turn: Turn, pivot: Vec, shift: Vec = [0, 0, 0]): Build {
	return {
		volumes: move(build.volumes, turn, pivot, shift),
		marks: build.marks.map((mark) => ({
			...mark,
			at: add(add(turned(turn, subtract(mark.at, pivot)), pivot), shift),
		})),
	};
}

/** Carries volumes without turning them. */
export function shifted(volumes: Volume[], shift: Vec): Volume[] {
	return move(volumes, STILL, [0, 0, 0], shift);
}
