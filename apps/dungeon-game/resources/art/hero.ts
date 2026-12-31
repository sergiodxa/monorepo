/**
 * The character of the player in every pose, from its look and what it wears. Each frame is drawn the first time
 * something reads it, so changing clothes in a fight costs only the frames that are shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Likeness } from "~/app/services/game/look";

import type { Outfit } from "./hero/palette";
import type { View } from "./hero/part";
import type { Bodies, Moment } from "./hero/poses/bodies";

import { rowsOf } from "./bitmap";
import { figureOf } from "./hero/figure";
import { DRAW } from "./hero/poses/draw";
import { GUARD } from "./hero/poses/guard";
import { HEAVE } from "./hero/poses/heave";
import { JAB } from "./hero/poses/jab";
import { PUNCH } from "./hero/poses/punch";
import { STRIKE } from "./hero/poses/strike";
import { THRUST } from "./hero/poses/thrust";
import { UPPERCUT } from "./hero/poses/uppercut";
import { WALK } from "./hero/poses/walk";
import { onUse } from "./on-use";

export type { Outfit } from "./hero/palette";
export type { Layer, View } from "./hero/part";
export type { Material } from "./hero/tones";
export { heroPalette } from "./hero/palette";
export { DYE_TONES, HEADBANDS, MATERIALS, SKIN_TONES, SWATCHES } from "./hero/tones";

/** The poses every view is drawn in; `walk` has four frames, `strike` and `punch` one for each side. */
export type Pose = "walk" | "strike" | "punch" | "guard" | "roll";

/** The frames of some poses, by pose and view. */
type Frames<Name extends string, Frame> = Readonly<Record<Name, Readonly<Record<View, Frame[]>>>>;

/** Every frame of a character as rows of letters, by pose and view. */
export type HeroFrames = Frames<Pose, string[]>;

/**
 * The poses of the weapons other than the long sword. `heave` raises something heavy, swings it and
 * slams it; `thrust` holds back and strikes; `draw` pulls a string and lets it go; `jab` is one fist
 * and the other, and an uppercut.
 */
export type FightPose = "heave" | "thrust" | "draw" | "jab";

/** Every frame of the poses of a fight as rows of letters, by pose and view. */
export type FightFrames = Frames<FightPose, string[]>;

/** Every frame of a character, by pose and view. */
export type HeroPoses = Frames<Pose | FightPose, Bitmap>;

/** The bodies of each pose, and how many rows the head goes down at each of its moments. */
const POSES: Readonly<Record<Exclude<Pose, "roll"> | FightPose, readonly [Bodies, number[]]>> = {
	walk: [WALK, [0, 1, 0, 1]],
	strike: [STRIKE, [1, 1]],
	punch: [PUNCH, [1, 1]],
	guard: [GUARD, [1]],
	heave: [HEAVE, [1, 1, 2]],
	thrust: [THRUST, [1, 1]],
	draw: [DRAW, [1, 1]],
	jab: [JAB, [1, 1, 1]],
};

/** The moment of the two fists whose arm passes before the face. */
const RISING: Readonly<Record<View, Moment>> = { down: "down 2", side: "side 2", up: "up 2" };

/** Draws every pose of a character from its look and what it wears, each frame when it is first read. */
export function heroPoses(look: Likeness, outfit: Outfit): HeroPoses {
	let { build, curl } = figureOf(look, outfit);

	function framesOf(pose: keyof typeof POSES, view: View): Bitmap[] {
		let [bodies, dips] = POSES[pose];
		return onUse(
			dips.map((dip, index) => () => {
				let moment: Moment = `${view} ${index}`;
				let arm = bodies === JAB && moment === RISING[view] ? UPPERCUT.frame(view) : undefined;
				return build(view, bodies.frame(moment), dip, arm);
			}),
		);
	}

	function poseOf(pose: keyof typeof POSES): Record<View, Bitmap[]> {
		return {
			down: framesOf(pose, "down"),
			side: framesOf(pose, "side"),
			up: framesOf(pose, "up"),
		};
	}

	return {
		walk: poseOf("walk"),
		strike: poseOf("strike"),
		punch: poseOf("punch"),
		guard: poseOf("guard"),
		roll: {
			down: onUse([() => curl("down")]),
			side: onUse([() => curl("side")]),
			up: onUse([() => curl("up")]),
		},
		heave: poseOf("heave"),
		thrust: poseOf("thrust"),
		draw: poseOf("draw"),
		jab: poseOf("jab"),
	};
}

/** Each letter of a palette as the key of itself, which is how the rows of a character have always been written. */
function lettersIn(palettes: Bitmap["colors"]): Record<string, string> {
	return Object.fromEntries(Object.keys(palettes).map((letter) => [letter, letter]));
}

/** Some poses of a character as rows of letters. */
function writtenPoses<Name extends Pose | FightPose>(
	look: Likeness,
	outfit: Outfit,
	names: ReadonlyArray<Name>,
): Frames<Name, string[]> {
	let poses = heroPoses(look, outfit);
	let write = (frame: Bitmap) => rowsOf(frame, lettersIn(frame.colors));
	let views = (name: Name) =>
		Object.fromEntries(
			Object.entries(poses[name]).map(([view, frames]) => [
				view,
				onUse(Array.from({ length: frames.length }, (_, index) => () => write(frames[index]!))),
			]),
		);
	return Object.fromEntries(names.map((name) => [name, views(name)])) as unknown as Frames<
		Name,
		string[]
	>;
}

/** The poses every character has as rows of letters, for the drawings that are still made from them. */
export function heroFrames(look: Likeness, outfit: Outfit): HeroFrames {
	return writtenPoses(look, outfit, ["walk", "strike", "punch", "guard", "roll"]);
}

/** The poses of the weapons other than the long sword as rows of letters. */
export function fightFrames(look: Likeness, outfit: Outfit): FightFrames {
	return writtenPoses(look, outfit, ["heave", "thrust", "draw", "jab"]);
}
