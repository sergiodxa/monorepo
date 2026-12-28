/**
 * What the people of the town tell of the foes below. Adventurers have been there and are always right;
 * neighbors repeat what they heard, and some of it is wrong. The seed and the day decide who tells what, so
 * asking again gets the same answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { DamageType } from "../damage";
import type { FoeSpecies, PersonId, Progress } from "../types";

import { DAMAGE_TYPES, MAGIC_DAMAGE_TYPES } from "../damage";
import { calendarOf, whereabouts } from "../guildmates/whereabouts";
import { SPECIES } from "../types";
import { NATURES, shownOn } from "../weaknesses";
import { DEPTHS } from "../world/balance";
import { hasBoss, isCity, isThreshold } from "../world/strata";

import type { Claim, Telling } from "./state";

import { BESTIARY } from "./balance";
import { homeOf, natureKnown, rarityOf } from "./lore";
import { NEIGHBORS, pageOf } from "./state";

/** How to tell something, by what it is about. */
type Claims = Partial<Record<Claim["kind"], Claim[]>>;

/** Whether somebody only knows what others say. */
export function isNeighbor(person: PersonId): boolean {
	return NEIGHBORS.some((id) => id === person);
}

/** Who has something to tell today, among those in the streets and in the Guild. */
export function tellersOf(seed: number, progress: Progress): PersonId[] {
	let { day, deepest, registered } = progress;
	if (!registered || deepest === 0) return [];
	let random = createRandom(seed).derive(`tellers-${day}`);
	let { neighbor, tellers } = BESTIARY.told;
	let quiet = tellers.findIndex((chance) => !random.bool(chance));
	let neighbors: PersonId[] = random.shuffle([...NEIGHBORS]);
	let adventurers: PersonId[] = random.shuffle(
		[...whereabouts(calendarOf(seed, progress))].flatMap(([id, { kind }]) =>
			kind === "street" || kind === "guild" ? [id] : [],
		),
	);
	return tellers.slice(0, quiet === -1 ? tellers.length : quiet).flatMap(() => {
		let from = random.bool(neighbor) ? neighbors : adventurers;
		return from.pop() ?? [];
	});
}

/** Whether what is said of a kind is so, however deep it has to be met to show it. */
export function isSo(species: FoeSpecies, claim: Exclude<Claim, { kind: "floor" }>): boolean {
	let { immune, resists, weak } = NATURES[species];
	if (claim.kind === "weak") return weak === claim.damage;
	return claim.kind === "immune" ? immune === claim.damage : resists.includes(claim.damage);
}

/**
 * What was told without anything taken for true that no longer is, for a playthrough saved before a kind of
 * foe changed. A rumor nobody proved yet stays, and a fight settles it as any other.
 */
export function stillTrue(told: ReadonlyArray<Telling>): Telling[] {
	return told.filter(({ claim, species, standing }) => {
		if (claim.kind === "floor" || standing === "rumor" || standing === "wrong") return true;
		return isSo(species, claim);
	});
}

/** The floors near the deepest one where a kind lives, which are the ones people tell of. */
function floorsNear(seed: number, progress: Progress, species: FoeSpecies): number[] {
	let { deepest, world } = progress;
	let { ahead, behind } = BESTIARY.told;
	let reach = Math.max(deepest, Math.min(DEPTHS.last - 1, deepest + ahead));
	return homeOf(seed, { deepest: reach, world }, species)
		.flatMap(({ from, to }) => Array.from({ length: to - from + 1 }, (_, step) => from + step))
		.filter((floor) => floor >= deepest - behind && !hasBoss(floor));
}

/** Whether somebody waits for the character to beat a kind. */
function isWanted({ jobs, requests }: Progress, species: FoeSpecies): boolean {
	let goal = jobs.taken?.goal;
	if (goal?.kind === "hunt" && goal.species === species) return true;
	return requests.taken.some(
		({ goal: asked, isDone }) => asked.kind === "foe" && asked.species === species && !isDone,
	);
}

/** The common kinds that live near, the ones that matter most often first. */
function kindsToTell(
	seed: number,
	progress: Progress,
	random: SeededRandom,
	from: "adventurer" | "neighbor",
): FoeSpecies[] {
	let { met, unmet, wanted } = BESTIARY.told.weights[from];
	let drawn = SPECIES.flatMap((species) => {
		if (rarityOf(species) !== "common") return [];
		if (floorsNear(seed, progress, species).length === 0) return [];
		let known = pageOf(progress.bestiary, species) === null ? unmet : met;
		let weight = isWanted(progress, species) ? wanted : known;
		return Array.from({ length: weight }, () => species);
	});
	return [...new Set(random.shuffle(drawn))];
}

/** What was already told of a kind. */
function toldOf({ bestiary }: Progress, species: FoeSpecies): Telling[] {
	return bestiary.told.filter((one) => one.species === species);
}

/** What is so of a kind and is not in its page yet: a floor only while it was never met. */
function truths(seed: number, progress: Progress, species: FoeSpecies): Claims {
	let floors = floorsNear(seed, progress, species);
	let { resists, weak } = shownOn(species, "common", floors.at(-1)!);
	let known = natureKnown(progress, species).filter(({ isKnown }) => isKnown);
	let isNew = (damage: DamageType) => !known.some((one) => one.damage === damage);
	let isPlaced =
		pageOf(progress.bestiary, species) !== null ||
		toldOf(progress, species).some(
			({ claim, standing }) => claim.kind === "floor" && standing === "known",
		);
	return {
		floor: isPlaced ? [] : floors.map((floor) => ({ kind: "floor", floor })),
		weak: [weak].filter(isNew).map((damage) => ({ kind: "weak", damage })),
		resists: resists.filter(isNew).map((damage) => ({ kind: "resists", damage })),
	};
}

/** Whether people tell stories of a type of damage; everybody knows that energy is the same to any foe. */
function isToldOf(damage: DamageType): boolean {
	return damage !== "energy";
}

/**
 * What somebody could believe of a kind and is not so: another type of damage, one it resists told as doing
 * nothing at all, or a floor close to its own and never deeper. It never praises what does badly.
 */
function mistakes(seed: number, progress: Progress, species: FoeSpecies): Claims {
	let floors = floorsNear(seed, progress, species);
	let { astray } = BESTIARY.told;
	let { immune, resists, weak } = NATURES[species];
	let traits = natureKnown(progress, species);
	let isKnown = (damage: DamageType) => traits.some((one) => one.isKnown && one.damage === damage);
	let isWhole = traits.every((one) => one.isKnown);
	let others = DAMAGE_TYPES.filter(isToldOf).filter(
		(damage) => ![weak, immune, ...resists].includes(damage),
	);
	let distance = (floor: number) => Math.min(...floors.map((own) => Math.abs(own - floor)));
	let isHome = pageOf(progress.bestiary, species) !== null;
	return {
		floor: Array.from({ length: isHome ? 0 : floors.at(-1)! }, (_, step) => step + 1)
			.filter((floor) => !hasBoss(floor) && !isCity(floor) && !isThreshold(floor))
			.filter((floor) => distance(floor) >= astray.from && distance(floor) <= astray.to)
			.map((floor) => ({ kind: "floor", floor })),
		weak: isKnown(weak) ? [] : others.map((damage) => ({ kind: "weak", damage })),
		resists: isWhole
			? []
			: [...others, ...(isKnown(weak) ? [] : [weak])].map((damage) => ({
					kind: "resists",
					damage,
				})),
		immune: isWhole
			? []
			: MAGIC_DAMAGE_TYPES.filter(
					(damage) => isToldOf(damage) && damage !== immune && damage !== weak && !isKnown(damage),
				).map((damage) => ({ kind: "immune", damage })),
	};
}

/** Whether two people say the very same thing. */
function isSameClaim(one: Claim, other: Claim): boolean {
	if (one.kind === "floor" || other.kind === "floor") {
		return one.kind === "floor" && other.kind === "floor" && one.floor === other.floor;
	}
	return one.kind === other.kind && one.damage === other.damage;
}

/** One of the things to tell, each subject as likely as the next, or null when there is none. */
function pickClaim(
	random: SeededRandom,
	claims: Claims,
	said: ReadonlyArray<Telling>,
): Claim | null {
	let subjects = Object.values(claims)
		.map((all) => all.filter((one) => !said.some(({ claim }) => isSameClaim(claim, one))))
		.filter((all) => all.length > 0);
	return subjects.length === 0 ? null : random.pick(random.pick(subjects));
}

/** What an adventurer can say of a kind, which leaves most of what it is for the fights. */
function wordOf(
	seed: number,
	progress: Progress,
	species: FoeSpecies,
	random: SeededRandom,
): Claim | null {
	let said = toldOf(progress, species).filter(({ standing }) => standing === "known");
	let facts = said.filter(({ claim }) => claim.kind !== "floor").length;
	let { floor = [], ...nature } = truths(seed, progress, species);
	let isFull = facts >= BESTIARY.told.most.facts;
	return pickClaim(random, isFull ? { floor } : { floor, ...nature }, said);
}

/** What a neighbor can say of a kind, right or wrong. */
function rumorOf(
	seed: number,
	progress: Progress,
	species: FoeSpecies,
	random: SeededRandom,
): Claim | null {
	let isWrong = random.bool(BESTIARY.told.wrong);
	let said = toldOf(progress, species);
	let rumors = said.filter(({ standing }) => standing === "rumor" || standing === "wrong");
	if (rumors.length >= BESTIARY.told.most.rumors) return null;
	return pickClaim(random, (isWrong ? mistakes : truths)(seed, progress, species), said);
}

/** What somebody already told today, so asking again gets the same words. */
export function toldToday({ bestiary, day }: Progress, person: PersonId): Telling | null {
	return bestiary.told.find((one) => one.by === person && one.day === day) ?? null;
}

/** What somebody has to tell today and has not told yet, or null. */
export function tellingOf(seed: number, progress: Progress, person: PersonId): Telling | null {
	if (toldToday(progress, person) !== null) return null;
	if (!tellersOf(seed, progress).includes(person)) return null;
	let { day } = progress;
	let isRumor = isNeighbor(person);
	let random = createRandom(seed).derive(`telling-${day}-${person}`);
	for (let species of kindsToTell(seed, progress, random, isRumor ? "neighbor" : "adventurer")) {
		let claim = (isRumor ? rumorOf : wordOf)(seed, progress, species, random);
		if (claim !== null) {
			return { species, by: person, day, claim, standing: isRumor ? "rumor" : "known" };
		}
	}
	return null;
}
