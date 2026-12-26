/**
 * The new level itself: the current layer is finished, an empty one opens above it, and the skills it
 * offers are kept with it, so the player can choose one now or at a later prayer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Attributes } from "../progress";

import { noAttributes } from "../progress";

import type { GrowthProgress } from "./types";

import { optionsOf } from "./choices";
import { nextFeat } from "./feats";
import { levelOf, newGrowth } from "./layers";
import { GrowthError } from "./missions";

/** A new level, to save at once. */
export interface Rise {
	growth: GrowthProgress;
	/** The new layer, empty. */
	attributes: Attributes;
}

/**
 * Opens the next level once the mission is won. Apply the pending experience first, since it belongs to
 * the layer being finished, and save right after. Fails with `not-won` before that.
 */
export function rise(
	growth: GrowthProgress,
	{ attributes, seed }: { attributes: Attributes; seed: number },
): Result<Rise, GrowthError> {
	if (growth.mission.state !== "won") return failure(new GrowthError("not-won"));
	let { god } = growth.mission;
	let level = levelOf(growth) + 1;
	let choice = { level, options: optionsOf(growth, seed) };
	return success({
		growth: {
			...newGrowth(),
			layers: [...growth.layers, { ...attributes }],
			skills: growth.skills,
			choices: [...growth.choices, choice],
			asked: [...growth.asked, nextFeat(growth, { god, level, seed })],
		},
		attributes: noAttributes(),
	});
}
