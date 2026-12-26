/**
 * What the skeletons share: their figure with what they carry in front of it or behind, and their light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";
import type { Vector } from "~/app/services/game/types";
import type { AllyPictures } from "~/resources/art/artwork";

import type { Brush, Scene } from "../scene";

import { drawBody, stride } from "../brush";
import { toned } from "../studio";

import type { AllyDrawing } from "./drawing";

import { FLASH, placeOf } from "./drawing";

/** The row where the skull of a skeleton ends. */
const NECK = 13;

/** What every skeleton is drawn with besides its own figure. */
export const BONES = {
	tall: 25,
	shadow: 1,
	light: { glow: "necromancy", size: 0.26 },
} as const satisfies Partial<AllyDrawing>;

/** Draws a skeleton, in white for the instant of a hit, and what it carries over it, or under it from behind. */
export function drawSkeleton(
	brush: Brush,
	{ time }: Scene,
	ally: Ally,
	{ carried, walk }: Pick<AllyPictures<never>, "walk"> & { carried: (at: Vector) => void },
): void {
	let { facing, sinceHit, walked } = ally;
	let at = placeOf(ally, time);
	let isBack = facing === "up";
	if (isBack) carried(at);
	drawBody(
		brush,
		toned(walk[stride(walked)]!, sinceHit < FLASH ? "flash" : null),
		at.x,
		at.y,
		1,
		NECK,
	);
	if (!isBack) carried(at);
}
