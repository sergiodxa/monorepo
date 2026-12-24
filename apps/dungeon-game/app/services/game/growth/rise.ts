/**
 * The new level itself: the current layer is finished, an empty one opens above it, and the god gives a
 * skill for what the character did. The seed decides the skill, so asking again gives the same one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { createRandom } from "@sdxc/random";
import { failure, success } from "@sdxc/result";

import type { Attributes } from "../progress";

import { noAttributes } from "../progress";

import type { EarnedSkill, GrowthProgress } from "./types";

import { levelOf, newGrowth } from "./layers";
import { GrowthError } from "./missions";
import { chooseSkill } from "./skills";
import { uniquesWaiting } from "./uniques";

/** A new level: what to save, and the skill to show. */
export interface Rise {
	growth: GrowthProgress;
	/** The new layer, empty. */
	attributes: Attributes;
	/** Null only for a character who already has every skill their deeds could bring. */
	skill: EarnedSkill | null;
}

/** The skill the level the character leaves behind brings. */
function skillFor(growth: GrowthProgress, seed: number): EarnedSkill | null {
	let level = levelOf(growth) + 1;
	let random = createRandom(seed).derive(`skill-${level}`);
	let uniques = uniquesWaiting(growth);
	if (uniques.length > 0) return { skill: random.pick(uniques), level, deed: "secret" };
	let chosen = chooseSkill(growth, random);
	return chosen === null ? null : { ...chosen, level };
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
	let skill = skillFor(growth, seed);
	return success({
		growth: {
			...newGrowth(),
			layers: [...growth.layers, { ...attributes }],
			skills: skill === null ? growth.skills : [...growth.skills, skill],
		},
		attributes: noAttributes(),
		skill,
	});
}
