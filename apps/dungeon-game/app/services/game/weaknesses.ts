/**
 * What each species is weak to, resists and is immune to. A species always has the same ones, and depth
 * reveals them in order, so what a player learns on the first floors stays true on the last.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { DamageType, MagicDamageType } from "./damage";
import type { Foe, FoeSpecies } from "./types";

import { WEAKNESS } from "./balance";
import { DAMAGE_TYPES } from "./damage";
import { isBoss } from "./foes/bosses";
import { isLone } from "./foes/guardian";
import { eachMonster } from "./styles/monsters";
import { SPECIES } from "./types";

/** What a species is, before depth decides how much of it shows. */
export interface Nature {
	weak: DamageType;
	/** What it resists, in the order depth reveals it. */
	resists: readonly [DamageType, DamageType];
	/** What does nothing to it. */
	immune?: MagicDamageType;
}

/** One met alone in a long fight, which any weapon wounds whole: all that it resists is magic. */
interface MagicalNature extends Nature {
	resists: readonly [MagicDamageType, MagicDamageType];
}

/** A boss, which one type of magic does nothing to. */
interface BossNature extends MagicalNature {
	immune: MagicDamageType;
}

/** The bosses, by what they are: a beast of the maze, two of venom, one of bronze, one of ice. */
const BOSS_NATURES = {
	minotaur: { weak: "pierce", resists: ["darkness", "ice"], immune: "earth" },
	arachne: { weak: "fire", resists: ["earth", "wind"], immune: "darkness" },
	hydra: { weak: "lightning", resists: ["ice", "earth"], immune: "darkness" },
	talos: { weak: "blunt", resists: ["wind", "ice"], immune: "fire" },
	fenrir: { weak: "fire", resists: ["wind", "darkness"], immune: "ice" },
	forerunner: { weak: "light", resists: ["wind", "earth"], immune: "darkness" },
} as const satisfies Partial<Record<FoeSpecies, BossNature>>;

/** The wanderers and the guardian, whose long fight every weapon can face too. */
const LONE_NATURES = {
	bellringer: { weak: "lightning", resists: ["wind", "fire"] },
	"lantern-moth": { weak: "wind", resists: ["fire", "light"] },
	"quarry-ram": { weak: "ice", resists: ["earth", "fire"] },
	"geode-mole": { weak: "blunt", resists: ["earth", "darkness"] },
	"prism-heron": { weak: "darkness", resists: ["light", "lightning"] },
	"dial-tortoise": { weak: "ice", resists: ["fire", "earth"] },
	"marble-dancer": { weak: "blunt", resists: ["earth", "lightning"] },
	"hollow-shepherd": { weak: "light", resists: ["darkness", "wind"] },
	guardian: { weak: "blunt", resists: ["earth", "lightning"] },
} as const satisfies Partial<Record<FoeSpecies, MagicalNature>>;

/**
 * Every species, by what it is made of. In each stratum no type is resisted by more than half of those
 * who live there, so whoever brings a second type of attack always has a use for the first.
 */
export const NATURES: Readonly<Record<FoeSpecies, Nature>> = {
	skeleton: { weak: "blunt", resists: ["pierce", "darkness"] },
	archer: { weak: "blunt", resists: ["pierce", "ice"] },
	bat: { weak: "wind", resists: ["darkness", "earth"] },
	guard: { weak: "lightning", resists: ["slash", "pierce"] },
	wolf: { weak: "fire", resists: ["ice", "wind"] },
	goblin: { weak: "slash", resists: ["earth", "blunt"] },
	"goblin-archer": { weak: "slash", resists: ["earth", "wind"] },

	spider: { weak: "fire", resists: ["darkness", "blunt"] },
	treant: { weak: "fire", resists: ["earth", "pierce"] },
	sprite: { weak: "darkness", resists: ["light", "wind"] },
	wasp: { weak: "ice", resists: ["darkness", "earth"] },
	hunter: { weak: "pierce", resists: ["wind", "light"] },

	eel: { weak: "pierce", resists: ["lightning", "ice"] },
	drowned: { weak: "light", resists: ["darkness", "ice"] },
	crab: { weak: "blunt", resists: ["slash", "pierce"] },
	siren: { weak: "lightning", resists: ["wind", "darkness"] },
	jelly: { weak: "fire", resists: ["blunt", "pierce"] },

	golem: { weak: "blunt", resists: ["pierce", "lightning"] },
	salamander: { weak: "ice", resists: ["fire", "earth"] },
	imp: { weak: "wind", resists: ["fire", "darkness"] },
	"smith-shade": { weak: "light", resists: ["darkness", "blunt"] },
	turret: { weak: "lightning", resists: ["pierce", "earth"] },

	"ice-wolf": { weak: "fire", resists: ["ice", "wind"] },
	fallen: { weak: "light", resists: ["darkness", "pierce"] },
	wisp: { weak: "wind", resists: ["slash", "ice"] },
	"frost-archer": { weak: "blunt", resists: ["pierce", "earth"] },
	wight: { weak: "light", resists: ["darkness", "slash"] },

	...LONE_NATURES,
	...BOSS_NATURES,
	...eachMonster("nature"),
};

/** Every species is one of these, which decides how much of its nature each depth reveals. */
export type Tier = "common" | "champion" | "boss";

/** How many resistances and immunities a tier shows from each depth on. */
const REVEALED: Readonly<Record<Tier, ReadonlyArray<{ resists: 0 | 1 | 2; immune: boolean }>>> = {
	common: [
		{ resists: 0, immune: false },
		{ resists: 1, immune: false },
		{ resists: 2, immune: false },
	],
	champion: [
		{ resists: 1, immune: false },
		{ resists: 2, immune: false },
		{ resists: 2, immune: false },
	],
	boss: [
		{ resists: 1, immune: false },
		{ resists: 1, immune: true },
		{ resists: 2, immune: true },
	],
};

/** How a type of damage does against a species. */
export type Verdict = "weak" | "resists" | "immune";

/** What a foe shows of its nature on a floor. */
export interface Shown {
	weak: DamageType;
	resists: ReadonlyArray<DamageType>;
	immune: DamageType | null;
}

/** Which of the three a foe is: the wanderers and the guardian count as champions do. */
export function tierOf({ species, traits }: Pick<Foe, "species" | "traits">): Tier {
	if (isBoss(species)) return "boss";
	return isLone(species) || traits !== undefined ? "champion" : "common";
}

/** What a tier of a species shows on a floor. */
export function shownOn(species: FoeSpecies, tier: Tier, floor: number): Shown {
	let { immune = null, resists, weak } = NATURES[species];
	let depth = WEAKNESS.reveals.filter((from) => floor >= from).length;
	let revealed = REVEALED[tier][depth]!;
	return {
		weak,
		resists: resists.slice(0, revealed.resists),
		immune: revealed.immune ? immune : null,
	};
}

/** The share a resistance takes away on a floor. */
export function resistanceAt(floor: number): number {
	let { from, least, most, until } = WEAKNESS.resistance;
	let share = Math.min(1, Math.max(0, (floor - from) / (until - from)));
	return least + (most - least) * share;
}

/** How a type of damage does against a foe on a floor, or null when it is like any other. */
export function verdictOf(
	foe: Pick<Foe, "species" | "traits">,
	damage: DamageType | undefined,
	floor: number,
): Verdict | null {
	if (damage === undefined) return null;
	let { immune, resists, weak } = shownOn(foe.species, tierOf(foe), floor);
	if (damage === weak) return "weak";
	if (damage === immune) return "immune";
	return resists.includes(damage) ? "resists" : null;
}

/** What a verdict multiplies the life a hit takes by on a floor. */
export function factorOf(verdict: Verdict | null, floor: number): number {
	switch (verdict) {
		case "weak":
			return WEAKNESS.weak;
		case "resists":
			return 1 - resistanceAt(floor);
		case "immune":
			return 0;
		case null:
			return 1;
	}
}

/**
 * What a verdict multiplies the power of a hit by against a shield and an armor. A resistance keeps its
 * first share there on every floor, so a resisted weapon still breaks the armor and the rest is patience.
 */
export function againstArmor(verdict: Verdict | null): number {
	if (verdict === "resists") return 1 - WEAKNESS.resistance.least;
	return factorOf(verdict, 0);
}

/** Something the player found out about a species, by hitting it. */
export interface Finding {
	species: FoeSpecies;
	damage: DamageType;
	/** How many hits have said it, which stops counting once they say it no more. */
	times: number;
}

/** The findings of a playthrough as they are saved. */
export const FINDINGS_SCHEMA = s.array(
	s.object({ species: s.enum_(SPECIES), damage: s.enum_(DAMAGE_TYPES), times: s.number() }),
);

/** The findings of a new playthrough: none. */
export function noFindings(): Finding[] {
	return [];
}

/**
 * Notes that a type of damage did better or worse than usual against a species.
 * @returns whether the hit still has to say it with a word.
 */
export function findOut(findings: Finding[], species: FoeSpecies, damage: DamageType): boolean {
	let known = findings.find((one) => one.species === species && one.damage === damage);
	if (known === undefined) findings.push({ species, damage, times: 1 });
	else if (known.times < WEAKNESS.said) known.times++;
	else return false;
	return true;
}

/** What is known of a species, by verdict, for the journal. */
export interface Lore {
	species: FoeSpecies;
	weak: DamageType[];
	resists: DamageType[];
	immune: DamageType[];
}

/** What the player found out, by species in the order of the dungeon. What nobody has seen is left out. */
export function loreOf(findings: ReadonlyArray<Finding>): Lore[] {
	return SPECIES.flatMap((species) => {
		let { immune, resists, weak } = NATURES[species];
		let known = findings.filter((one) => one.species === species).map(({ damage }) => damage);
		if (known.length === 0) return [];
		return [
			{
				species,
				weak: known.filter((type) => type === weak),
				resists: resists.filter((type) => known.includes(type)),
				immune: known.filter((type) => type === immune),
			},
		];
	});
}
