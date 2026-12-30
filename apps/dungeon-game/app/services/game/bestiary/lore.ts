/**
 * What the bestiary tells of a kind of foe: how much of what it is has been learned, from which depth each
 * part shows, and the floors where it can be found among the ones the character reached.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { FoeSpecies, PersonId, Progress } from "../types";
import type { Tier } from "../weaknesses";

import { WEAKNESS } from "../balance";
import { isBoss } from "../foes/bosses";
import { isLone } from "../foes/guardian";
import { guardOf } from "../foes/guards";
import { speciesOn } from "../foes/parties";
import { lordOn } from "../lords/sanctuaries";
import { NATURES, shownOn } from "../weaknesses";
import { DEPTHS } from "../world/balance";
import { hasBoss, isCity, isThreshold, stratumOf } from "../world/strata";

import type { BestiaryPage, Span } from "./state";

import { BESTIARY } from "./balance";
import { depthOf, pageOf, withFloor } from "./state";

/** How often a kind of foe is met, which decides how fast it is learned. */
export type Rarity = keyof typeof BESTIARY.learns;

/** How often a kind of foe is met. */
export function rarityOf(species: FoeSpecies): Rarity {
	if (isBoss(species)) return "boss";
	return isLone(species) ? "lone" : "common";
}

/** One thing about what a foe is. */
export interface Trait {
	verdict: "weak" | "resists" | "immune";
	damage: DamageType;
	/** Whether the character knows it. */
	isKnown: boolean;
	/** How many more have to fall for it to be known; 0 once it is. */
	left: number;
	/** The adventurer who told of it, while the character has not seen it for themselves. */
	by: PersonId | null;
	/** The floor from which any of them shows it, and from which their champions do. */
	from: number;
	championsFrom: number;
}

/** The first floor from which a tier of a species shows something. */
function shownFrom(species: FoeSpecies, tier: Tier, damage: DamageType): number {
	let depths = [1, ...WEAKNESS.reveals];
	return depths.find((floor) => {
		let { immune, resists, weak } = shownOn(species, tier, floor);
		return [weak, immune, ...resists].includes(damage);
	})!;
}

/** How much a page has taught: every fall, and more for the ones that had more to them. */
function studyOf(species: FoeSpecies, page: BestiaryPage | null): number {
	if (page === null) return 0;
	let extra = rarityOf(species) === "common" ? page.champions * (BESTIARY.champion - 1) : 0;
	return page.beaten + extra;
}

/** The deepest floor a kind of foe was met on; 1 when nobody wrote down where. */
function deepestOf(page: BestiaryPage | null): number {
	return page?.met.at(-1)?.to ?? 1;
}

/**
 * What a kind of foe is, in the order it is learned. A hit that already told something counts as knowing
 * it, and so does the word of an adventurer. What does not show yet at the depths it was met on is left out.
 */
export function natureKnown(
	{ bestiary, findings }: Pick<Progress, "bestiary" | "findings">,
	species: FoeSpecies,
): Trait[] {
	let page = pageOf(bestiary, species);
	let study = studyOf(species, page);
	let rarity = rarityOf(species);
	let { immune, resists, weak } = NATURES[species];
	let [common, champion] = {
		common: ["common", "champion"] as const,
		lone: ["champion", "champion"] as const,
		boss: ["boss", "boss"] as const,
	}[rarity];
	let { first, second, weak: soon } = BESTIARY.learns[rarity];
	let parts = [
		{ verdict: "weak" as const, damage: weak, at: soon },
		{ verdict: "resists" as const, damage: resists[0], at: first },
		{ verdict: "resists" as const, damage: resists[1], at: second },
		...(immune === undefined
			? []
			: [{ verdict: "immune" as const, damage: immune, at: BESTIARY.learns.boss.immune }]),
	].sort((one, other) => one.at - other.at);
	return parts.flatMap(({ at, damage, verdict }) => {
		let isFound = findings.some((one) => one.species === species && one.damage === damage);
		let championsFrom = shownFrom(species, champion, damage);
		let isShown = championsFrom <= deepestOf(page);
		let isSeen = bestiary.isWhole || isFound || (isShown && study >= at);
		let word = isSeen
			? undefined
			: bestiary.told.find(
					({ claim, species: one, standing }) =>
						one === species &&
						standing === "known" &&
						claim.kind === verdict &&
						claim.damage === damage,
				);
		if (!isSeen && !isShown && word === undefined) return [];
		let isKnown = isSeen || word !== undefined;
		let left = isKnown ? 0 : at - study;
		let from = shownFrom(species, common, damage);
		return [{ verdict, damage, isKnown, left, by: word?.by ?? null, from, championsFrom }];
	});
}

/** What is known of where to hit a kind of foe at one depth. */
export interface Spots {
	/** The floors of that depth. */
	floors: Span;
	falls: number;
	isKnown: boolean;
}

/** Where a kind of foe is known well enough to hit it harder, and how far the rest of its depths are. */
export function spotsOf({ bestiary }: Pick<Progress, "bestiary">, species: FoeSpecies): Spots[] {
	if (rarityOf(species) !== "common") return [];
	return (pageOf(bestiary, species)?.depths ?? []).map(({ falls, from }) => ({
		floors: { from, to: from + DEPTHS.stratum - 1 },
		falls,
		isKnown: falls >= BESTIARY.spots.falls,
	}));
}

/**
 * What a hit on a kind of foe is worth on a floor, more once it is known where to hit it at that depth. It is
 * the same for the character and for everybody on their side.
 */
export function insightOn(
	progress: Pick<Progress, "bestiary">,
	species: FoeSpecies,
	floor: number,
): number {
	if (progress.bestiary.isWhole) return rarityOf(species) === "common" ? BESTIARY.spots.harm : 1;
	let here = spotsOf(progress, species).find(({ floors }) => floors.from === depthOf(floor));
	return here?.isKnown === true ? BESTIARY.spots.harm : 1;
}

/** Whether a kind of foe shows something else deeper than it was met, which the character does not know yet. */
export function hasMore(
	progress: Pick<Progress, "bestiary" | "findings">,
	species: FoeSpecies,
): boolean {
	if (progress.bestiary.isWhole) return false;
	let deepest = deepestOf(pageOf(progress.bestiary, species));
	let tier = { common: "champion", lone: "champion", boss: "boss" } as const;
	let here = shownOn(species, tier[rarityOf(species)], deepest);
	let { immune, resists } = NATURES[species];
	let isDeeper = here.resists.length < resists.length || (here.immune ?? undefined) !== immune;
	let known = natureKnown(progress, species).filter(({ isKnown }) => isKnown);
	return isDeeper && known.length < 1 + resists.length + (immune === undefined ? 0 : 1);
}

/** The floors of a playthrough each kind of foe can be found on, until it reaches a new one. */
const HOMES = new Map<string, Map<FoeSpecies, Span[]>>();

/** Where every kind of foe can be found, down to the deepest floor reached. */
function homesOf(seed: number, { deepest, world }: Pick<Progress, "deepest" | "world">) {
	let key = [seed, deepest, world.charted, world.run].join();
	let known = HOMES.get(key);
	if (known !== undefined) return known;
	let homes = new Map<FoeSpecies, Span[]>();
	let add = (species: FoeSpecies, floor: number) =>
		homes.set(species, withFloor(homes.get(species) ?? [], floor));
	for (let floor = 1; floor <= deepest; floor++) {
		if (isCity(floor) || isThreshold(floor)) continue;
		for (let species of speciesOn(stratumOf(seed, floor, world), floor)) add(species, floor);
		let lord = lordOn(seed, floor, world);
		if (lord !== null) add(lord, floor);
		if (hasBoss(floor)) add(guardOf(seed, floor, world), floor);
	}
	HOMES.clear();
	HOMES.set(key, homes);
	return homes;
}

/** The floors where a kind of foe can be found among the ones the character reached; none for a wanderer. */
export function homeOf(
	seed: number,
	progress: Pick<Progress, "deepest" | "world">,
	species: FoeSpecies,
): ReadonlyArray<Span> {
	return homesOf(seed, progress).get(species) ?? [];
}
