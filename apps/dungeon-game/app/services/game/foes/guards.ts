/**
 * Who guards the stairs of each floor city. A stratum has one boss of its own; the Abyss has six dragons with a name,
 * which take turns down there, so whoever goes on meets each of them once before any comes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { FoeSpecies } from "../types";
import type { DenId, WorldProgress } from "../world/types";

import { DEPTHS } from "../world/balance";
import { bossRuleOf } from "../world/dungeon";

import type { GuardSpecies } from "./bosses";

import { BOSS_OF, isGuard } from "./bosses";
import { COLOR_OF, isNamedDragon, NAMED_DRAGONS } from "./named-dragons";
import { bossPartyOf } from "./parties";

/** The dragons only the Abyss has, Fafnir first, since the first stairs it guards are always its own. */
export const ABYSS_GUARDS = [BOSS_OF.abyss, ...NAMED_DRAGONS] as const;

/** The first floor of the Abyss a boss guards. */
export const FIRST_GUARDED = DEPTHS.last + DEPTHS.stratum - 1;

/** The dragons of a round of turns, none of which follows itself from the round before. */
function roundOf(seed: number, round: number): GuardSpecies[] {
	let random = createRandom(seed).derive(`dragons-${round}`);
	if (round === 0) return [BOSS_OF.abyss, ...random.shuffle(NAMED_DRAGONS)];
	let order: GuardSpecies[] = random.shuffle(ABYSS_GUARDS);
	let isTwice = order[0] === roundOf(seed, round - 1).at(-1);
	return isTwice ? [...order.slice(1), order[0]!] : order;
}

/** The boss that guards the stairs of a floor. */
export function guardOf(seed: number, floor: number, world: WorldProgress): GuardSpecies {
	let rule = bossRuleOf(seed, floor, world);
	if (rule !== "abyss") return BOSS_OF[rule];
	let turn = 0;
	for (let above = FIRST_GUARDED; above < floor; above += DEPTHS.stratum) {
		if (bossRuleOf(seed, above, world) === "abyss") turn++;
	}
	let { length } = ABYSS_GUARDS;
	return roundOf(seed, Math.floor(turn / length))[turn % length]!;
}

/** A boss with those who wait beside it, the boss first: a dragon has two whelps of its color. */
export function partyOf(species: GuardSpecies): FoeSpecies[] {
	if (isNamedDragon(species)) {
		let whelp = `${COLOR_OF[species]}-whelp` as const;
		return [species, whelp, whelp];
	}
	let rule = (Object.keys(BOSS_OF) as (keyof typeof BOSS_OF)[]).find(
		(id) => BOSS_OF[id] === species,
	);
	return bossPartyOf(rule!);
}

/** Whether a species guards stairs only in the Abyss. */
export function isOfAbyss(species: FoeSpecies): species is DenId {
	return isGuard(species) && (ABYSS_GUARDS as ReadonlyArray<FoeSpecies>).includes(species);
}
