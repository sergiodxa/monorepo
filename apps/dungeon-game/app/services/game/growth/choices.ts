/**
 * The skill each new level lets the player choose: a few for what the character did, with others beside
 * them when they did little. A level whose choice was left for later keeps it until the next prayer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { EarnedSkill, GrowthProgress, SkillChoice } from "./types";

import { SKILLS_OFFERED } from "./balance";
import { levelOf } from "./layers";
import { chooseSkill, hasSkill, SKILL_IDS } from "./skills";
import { uniqueOf, uniquesWaiting } from "./uniques";

/** Completes some options with skills the character lacks, chosen by the seed, as far as there are any. */
function fill(growth: GrowthProgress, kept: EarnedSkill[], level: number, seed: number) {
	let random = createRandom(seed).derive(`choice-${level}`);
	let options = [...kept];
	let left = SKILL_IDS.filter(
		(id) => !hasSkill(growth, id) && !kept.some((one) => one.skill === id),
	);
	while (options.length < SKILLS_OFFERED && left.length > 0) {
		let skill = random.pick(left);
		left = left.filter((id) => id !== skill);
		options.push({ skill, level, deed: "fought" });
	}
	return options;
}

/**
 * What the level after the current one offers: the unique skills already met first, and then skills for
 * the deeds of the level, the ones done most being the likeliest. The same seed offers the same ones.
 */
export function optionsOf(growth: GrowthProgress, seed: number): EarnedSkill[] {
	let level = levelOf(growth) + 1;
	let random = createRandom(seed).derive(`skill-${level}`);
	let options: EarnedSkill[] = uniquesWaiting(growth)
		.slice(0, SKILLS_OFFERED)
		.map((skill) => ({ skill, level, deed: "secret" }));
	while (options.length < SKILLS_OFFERED) {
		let chosen = chooseSkill({ ...growth, skills: [...growth.skills, ...options] }, random);
		if (chosen === null) break;
		options.push({ ...chosen, level });
	}
	return fill(growth, options, level, seed);
}

/**
 * The first level whose skill is still to be chosen, or null when none is. It includes the levels of older
 * saves that brought no skill, and leaves out whatever the character learned since it was offered.
 */
export function choiceOf(growth: GrowthProgress, seed: number): SkillChoice | null {
	for (let level = 2; level <= levelOf(growth); level++) {
		if (growth.skills.some((skill) => skill.level === level)) continue;
		let offered = growth.choices.find((choice) => choice.level === level)?.options ?? [];
		let kept = offered.filter(
			({ deed, skill }) =>
				!hasSkill(growth, skill) && !(deed === "secret" && uniqueOf(growth) !== null),
		);
		let options = fill(growth, kept, level, seed);
		return options.length === 0 ? null : { level, options };
	}
	return null;
}

/** The growth once a skill is chosen, which ends the choice of its level. */
export function learnSkill(growth: GrowthProgress, skill: EarnedSkill): GrowthProgress {
	return {
		...growth,
		skills: [...growth.skills, skill],
		choices: growth.choices.filter(({ level }) => level !== skill.level),
	};
}
