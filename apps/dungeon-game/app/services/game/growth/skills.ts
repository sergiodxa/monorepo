/**
 * The normal skills: what earns each one, what it changes, and how the god chooses one at a new level.
 * There are enough for far more than ten levels, and the ones already owned are never offered again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { Knobs } from "./effects";
import type { Deed, GrowthProgress, LevelRecord } from "./types";

import { SECOND_WIND } from "./balance";
import { weightOf } from "./record";
import { DEEDS } from "./types";

/** A skill: the deed that earns it and what it does to the character's effects. */
export interface Skill {
	deed: Deed;
	/** What it always changes. A skill without any is about certain blows, which `strikeOf` reads. */
	always?: Partial<Knobs>;
	/** What it changes while the character has a wound. */
	wounded?: Partial<Knobs>;
	/** What it changes while enough foes are near. */
	surrounded?: Partial<Knobs>;
}

/** Every normal skill. A save names them, so one that is retired keeps its entry here. */
export const SKILLS = {
	"deep-well": { deed: "magic", always: { mana: 1.4 } },
	"clear-spring": { deed: "magic", always: { manaRecovery: 1.5 } },
	"quick-tongue": { deed: "magic", always: { chant: 0.7 } },
	"living-ember": { deed: "magic", always: { spellPower: 1.2 } },

	"quick-hands": { deed: "melee", always: { swing: 1.15 } },
	"final-cut": { deed: "melee" },
	"kind-edge": { deed: "melee", always: { weaponWear: 0.6 } },

	"true-flight": { deed: "bow" },
	"light-string": { deed: "bow", always: { draw: 1.25 } },

	"gritted-teeth": { deed: "hurt", wounded: { cost: 0.75 } },
	"mended-seams": { deed: "hurt", always: { armorWear: 0.7 } },
	"quick-sip": { deed: "hurt", always: { drink: 0.6 } },

	"many-hands": { deed: "surrounded" },
	"rooted-feet": { deed: "surrounded", surrounded: { stagger: 0.5 } },

	riposte: { deed: "dodged" },
	"light-feet": { deed: "dodged", always: { rollCost: 0.75 } },
	"long-roll": { deed: "dodged", always: { roll: 1.2 } },

	"firm-arm": { deed: "guarded", always: { guardCost: 0.75 } },
	"patient-hand": { deed: "guarded", always: { parry: 1.35 } },
	"second-wind": { deed: "guarded", always: { parryStamina: SECOND_WIND } },

	"soft-step": { deed: "unseen", always: { noise: 0.65 } },
	"cold-start": { deed: "unseen" },

	"fire-keeper": { deed: "deep", always: { camp: 1 } },
	"night-eyes": { deed: "deep", always: { light: 1.25 } },
	"long-road": { deed: "deep", always: { runCost: 0.6 } },

	"giant-slayer": { deed: "stronger" },
	unshaken: { deed: "stronger", always: { strongGuardCost: 0.6 } },

	"open-lungs": { deed: "fought", always: { stamina: 1.2 } },
	"steady-breath": { deed: "fought", always: { recovery: 1.2 } },
	"quick-study": { deed: "fought", always: { learning: 1.1 } },
	"spare-loop": { deed: "fought", always: { beltPotions: 1 } },
} as const satisfies Record<string, Skill>;

/** The name of a normal skill. */
export type SkillId = keyof typeof SKILLS;

/** The names of every normal skill. */
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** Whether the character has a skill, of either kind. */
export function hasSkill(
	{ skills }: GrowthProgress,
	id: GrowthProgress["skills"][number]["skill"],
) {
	return skills.some(({ skill }) => skill === id);
}

/** A deed that can still bring a skill, with its weight and the skills left in it. */
interface Offer {
	deed: Deed;
	weight: number;
	skills: SkillId[];
}

/** What the level's record can bring: the deeds done that still have a skill the character lacks. */
export function offersFor(growth: GrowthProgress, record: LevelRecord): Offer[] {
	let left = SKILL_IDS.filter((id) => !hasSkill(growth, id));
	return DEEDS.map((deed) => ({
		deed,
		weight: weightOf(record, deed),
		skills: left.filter((id) => SKILLS[id].deed === deed),
	})).filter(({ skills, weight }) => skills.length > 0 && weight > 0);
}

/**
 * Chooses the skill of a new level: first a deed by its weight, then one of its skills. Answers null only
 * when nothing the character did has a skill left to give.
 */
export function chooseSkill(
	growth: GrowthProgress,
	random: Random,
): { skill: SkillId; deed: Deed } | null {
	let offers = offersFor(growth, growth.record);
	let place = random.next() * offers.reduce((sum, { weight }) => sum + weight, 0);
	for (let { deed, skills, weight } of offers) {
		place -= weight;
		if (place < 0) return { skill: random.pick(skills), deed };
	}
	let last = offers.at(-1);
	return last === undefined ? null : { skill: random.pick(last.skills), deed: last.deed };
}
