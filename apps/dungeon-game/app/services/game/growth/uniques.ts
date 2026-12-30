/**
 * The secret conditions of the unique skills, and the vague hints the god gives about them. A character
 * has at most one, so once it is earned the conditions and the hints go quiet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type {
	EarnedSkill,
	FightLog,
	GrowthProgress,
	Happening,
	LevelRecord,
	UniqueSkill,
} from "./types";

import { BADLY_WOUNDED, HINT_EVERY, OATH_FIGHTS } from "./balance";
import { levelOf } from "./layers";
import { hasSkill } from "./skills";
import { UNIQUE_SKILLS } from "./types";

/** Whether a skill is one of the unique ones, whose condition is told only once it was met. */
export function isUnique(skill: EarnedSkill["skill"]): skill is UniqueSkill {
	return UNIQUE_SKILLS.some((unique) => unique === skill);
}

/** The unique skill the character has, or null. */
export function uniqueOf(growth: GrowthProgress): UniqueSkill | null {
	return UNIQUE_SKILLS.find((skill) => hasSkill(growth, skill)) ?? null;
}

/** The conditions that beating a boss just met. */
export function secretsOf(
	fight: FightLog,
	{ wounds }: Happening & { kind: "felled" },
): UniqueSkill[] {
	let met: UniqueSkill[] = [];
	if (wounds >= BADLY_WOUNDED) met.push("last-flame");
	if (!fight.isTouched) met.push("void-step");
	if (fight.basics > 0 && !fight.usedMore) met.push("echo");
	return met;
}

/** Whether a whole level went by without leaving a fight, with enough of them to mean something. */
function keptOath({ fights, fled, isWhole }: LevelRecord): boolean {
	return isWhole && fled === 0 && fights >= OATH_FIGHTS;
}

/** The unique skills the next level can bring: one of these for certain, or a normal one when empty. */
export function uniquesWaiting(growth: GrowthProgress): UniqueSkill[] {
	if (uniqueOf(growth) !== null) return [];
	return keptOath(growth.record) ? [...growth.secrets, "oath"] : growth.secrets;
}

/**
 * What the god hints at on a day, or null on most of them. It is about one unique skill, the same all
 * day; `isMet` says whether it is already waiting, which has words of its own.
 */
export function hintOf(
	growth: GrowthProgress,
	seed: number,
	day: number,
): { skill: UniqueSkill; isMet: boolean } | null {
	if (uniqueOf(growth) !== null || day % HINT_EVERY !== 0) return null;
	let skill = createRandom(seed)
		.derive(`hint-${levelOf(growth)}-${day}`)
		.pick(UNIQUE_SKILLS);
	return { skill, isMet: growth.secrets.includes(skill) };
}
