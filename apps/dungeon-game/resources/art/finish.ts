/**
 * How the hit that ends a chain moves: the weapon goes back, passes through its cut and stays at the end of it,
 * with a body for each part. The bodies are ones the character already has, so a finisher paints nothing new.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FightPose, Pose, View } from "./hero";

/** A moment of a finisher, and where its weapon is in it. */
interface Key {
	/** The share of the hit it is at. */
	at: number;
	/** The body from this moment on. */
	body: readonly [pose: Pose | FightPose, frame: number];
	/** The hand, in units from between the feet. */
	x: number;
	y: number;
	/** How far the weapon turns away from where the character faces, in radians, clockwise. */
	turn: number;
	/** Whether the weapon is before the body. */
	isFront: boolean;
}

/** The moments of a finisher from each side, the first one at 0 and the last one at 1. */
type Keys = Readonly<Record<View, ReadonlyArray<Key>>>;

/**
 * The movements of the finishers: a wide slash, and something heavy swung from its highest
 * point or brought down on the floor.
 */
export type Finish = "slash" | "sweep" | "smash";

/** The wide slash: from across the body to the open arm, and from over the shoulder to the floor from the side. */
const SLASH: Keys = {
	down: [
		{ at: 0, body: ["strike", 0], x: 3, y: -5.5, turn: -1.3, isFront: true },
		{ at: 0.15, body: ["strike", 0], x: 4, y: -6, turn: -1.6, isFront: true },
		{ at: 0.32, body: ["strike", 0], x: 2, y: -5, turn: -0.4, isFront: true },
		{ at: 0.42, body: ["thrust", 0], x: -4, y: -5, turn: 0.7, isFront: true },
		{ at: 0.58, body: ["thrust", 0], x: -6.5, y: -6, turn: 1.5, isFront: true },
		{ at: 1, body: ["thrust", 0], x: -6.5, y: -5.5, turn: 1.65, isFront: true },
	],
	side: [
		{ at: 0, body: ["heave", 0], x: 3, y: -8, turn: -1.9, isFront: true },
		{ at: 0.15, body: ["heave", 0], x: 2, y: -8, turn: -2.5, isFront: true },
		{ at: 0.24, body: ["strike", 0], x: 5.5, y: -8, turn: -1.4, isFront: true },
		{ at: 0.45, body: ["strike", 0], x: 6, y: -6, turn: 0.6, isFront: true },
		{ at: 0.55, body: ["heave", 2], x: 5, y: -4.5, turn: 1.05, isFront: true },
		{ at: 1, body: ["heave", 2], x: 5, y: -4.5, turn: 1.2, isFront: true },
	],
	up: [
		{ at: 0, body: ["strike", 0], x: 7.5, y: -9.5, turn: -0.2, isFront: false },
		{ at: 0.15, body: ["strike", 0], x: 7, y: -10, turn: -0.45, isFront: false },
		{ at: 0.45, body: ["strike", 0], x: 7.5, y: -9, turn: 1.1, isFront: false },
		{ at: 0.58, body: ["thrust", 0], x: 6.5, y: -6.5, turn: 1.6, isFront: false },
		{ at: 1, body: ["thrust", 0], x: 6.5, y: -6, turn: 1.75, isFront: false },
	],
};

/** Something heavy from over the shoulder, all the way around the front, until its weight stops on the floor. It is
 * raised until the share its edge begins to cut at. */
const SWEEP: Keys = {
	down: [
		{ at: 0, body: ["heave", 0], x: -5, y: -8.5, turn: 2.64, isFront: true },
		{ at: 0.24, body: ["heave", 0], x: -5, y: -10, turn: 2.35, isFront: true },
		{ at: 0.3, body: ["heave", 0], x: -5, y: -9.5, turn: 2.2, isFront: true },
		{ at: 0.36, body: ["heave", 1], x: -3, y: -6.5, turn: 1.5, isFront: true },
		{ at: 0.6, body: ["heave", 1], x: 1.5, y: -5, turn: -0.6, isFront: true },
		{ at: 0.78, body: ["heave", 2], x: 3, y: -4, turn: -1.45, isFront: true },
		{ at: 1, body: ["heave", 2], x: 3, y: -3.5, turn: -1.7, isFront: true },
	],
	side: [
		{ at: 0, body: ["heave", 0], x: 5, y: -8, turn: -1.32, isFront: false },
		{ at: 0.24, body: ["heave", 0], x: 5, y: -11, turn: -1.45, isFront: false },
		{ at: 0.3, body: ["heave", 0], x: 5.5, y: -11, turn: -1.4, isFront: false },
		{ at: 0.36, body: ["heave", 1], x: 5.5, y: -8, turn: -1, isFront: true },
		{ at: 0.6, body: ["heave", 1], x: 5.5, y: -7, turn: 0.7, isFront: true },
		{ at: 0.78, body: ["heave", 2], x: 5, y: -4.5, turn: 1.25, isFront: true },
		{ at: 1, body: ["heave", 2], x: 5, y: -4, turn: 1.4, isFront: true },
	],
	up: [
		{ at: 0, body: ["heave", 0], x: 6, y: -9.5, turn: 0.45, isFront: false },
		{ at: 0.24, body: ["heave", 0], x: 6.5, y: -10.5, turn: 1, isFront: false },
		{ at: 0.3, body: ["heave", 0], x: 6, y: -11, turn: 1.1, isFront: false },
		{ at: 0.36, body: ["heave", 1], x: 3, y: -13, turn: 0.8, isFront: false },
		{ at: 0.6, body: ["heave", 1], x: -1.5, y: -14, turn: -0.7, isFront: false },
		{ at: 0.78, body: ["heave", 2], x: -3, y: -12.5, turn: -1.4, isFront: false },
		{ at: 1, body: ["heave", 2], x: -3, y: -12, turn: -1.65, isFront: false },
	],
};

/** Something heavy brought down on the floor, where it jumps once with the dust it raises. */
const SMASH: Keys = {
	down: [
		{ at: 0, body: ["heave", 0], x: -5, y: -8.5, turn: 2.64, isFront: true },
		{ at: 0.3, body: ["heave", 0], x: -5, y: -10.5, turn: 2.3, isFront: true },
		{ at: 0.4, body: ["heave", 1], x: -3, y: -8, turn: 1.6, isFront: true },
		{ at: 0.58, body: ["heave", 2], x: 0, y: -4, turn: 0, isFront: true },
		{ at: 0.68, body: ["heave", 2], x: 0, y: -5, turn: 0.12, isFront: true },
		{ at: 0.8, body: ["heave", 2], x: 0, y: -4, turn: 0, isFront: true },
		{ at: 1, body: ["heave", 2], x: 0, y: -4, turn: 0, isFront: true },
	],
	side: [
		{ at: 0, body: ["heave", 0], x: 5, y: -8, turn: -1.32, isFront: false },
		{ at: 0.3, body: ["heave", 0], x: 5.5, y: -11.5, turn: -1.45, isFront: false },
		{ at: 0.4, body: ["heave", 1], x: 5, y: -9, turn: -1.1, isFront: true },
		{ at: 0.58, body: ["heave", 2], x: 5, y: -4.5, turn: 0.18, isFront: true },
		{ at: 0.68, body: ["heave", 2], x: 5, y: -5.5, turn: 0.02, isFront: true },
		{ at: 0.8, body: ["heave", 2], x: 5, y: -4.5, turn: 0.18, isFront: true },
		{ at: 1, body: ["heave", 2], x: 5, y: -4.5, turn: 0.18, isFront: true },
	],
	up: [
		{ at: 0, body: ["heave", 0], x: 6, y: -9.5, turn: 0.45, isFront: false },
		{ at: 0.3, body: ["heave", 0], x: 6, y: -11, turn: 0.75, isFront: false },
		{ at: 0.4, body: ["heave", 1], x: 3, y: -13, turn: 0.5, isFront: false },
		{ at: 0.58, body: ["heave", 2], x: 0, y: -13, turn: 0, isFront: false },
		{ at: 0.68, body: ["heave", 2], x: 0, y: -13.5, turn: 0.1, isFront: false },
		{ at: 0.8, body: ["heave", 2], x: 0, y: -13, turn: 0, isFront: false },
		{ at: 1, body: ["heave", 2], x: 0, y: -13, turn: 0, isFront: false },
	],
};

const FINISHES: Readonly<Record<Finish, Keys>> = {
	slash: SLASH,
	sweep: SWEEP,
	smash: SMASH,
};

/** Where the weapon of a finisher is at a share of it, and the body that goes with it. */
export function finishAt(finish: Finish, view: View, share: number): Omit<Key, "at"> {
	let keys = FINISHES[finish][view];
	let next = keys.findIndex(({ at }) => at > share);
	if (next === -1) return keys.at(-1)!;
	let [from, to] = [keys[Math.max(0, next - 1)]!, keys[next]!];
	let part = to.at === from.at ? 0 : (share - from.at) / (to.at - from.at);
	let mix = (key: "x" | "y" | "turn") => from[key] + (to[key] - from[key]) * part;
	return { ...from, x: mix("x"), y: mix("y"), turn: mix("turn") };
}
