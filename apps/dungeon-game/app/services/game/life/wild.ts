/**
 * What hunting one kind a lot does to the dungeon: the rest of it keeps away for some days, what it ate multiplies, and
 * that can fill a floor. It ends by itself, and a room never has fewer foes for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { AdventurerId, EconomyProgress, Scarcity } from "../economy/state";
import type { Game } from "../engine";
import type { Foe, FoeSpecies, Progress } from "../types";

import { inTurn } from "../economy/state";
import { createFoe } from "../foes/create";
import { powerOf } from "../foes/state";

import { WILD } from "./balance";
import { foodOf, isInChain } from "./chains";

/** Notes the fall of a foe of some chain. Those that came because of something else count for nothing. */
export function noteHunted({ floor, progress }: Game, foe: Foe): void {
	let { economy } = progress;
	let { isHorde, isMission, isSpawned, serves, species } = foe;
	if (!isInChain(species) || [isHorde, isMission, isSpawned, serves].some(Boolean)) return;
	if (economy.stirrings.some((one) => one.floor === floor && one.species === species)) return;
	let { hunted, scarce } = economy.wild;
	if (scarce.some((one) => one.species === species)) return;
	let before = hunted.find((one) => one.species === species)?.count ?? 0;
	let others = hunted.filter((one) => one.species !== species);
	let wild = { ...economy.wild, hunted: [...others, { species, count: before + 1 }] };
	progress.economy = { ...economy, wild };
}

/** Passes a day: what was scarce comes back, the kind hunted the most keeps away, and the rest is slowly forgotten. */
export function passWildDay({ day, economy }: Pick<Progress, "day" | "economy">): {
	wild: EconomyProgress["wild"];
	/** The kind that keeps away from today on, or null. */
	missing: FoeSpecies | null;
} {
	let { hunted, scarce } = economy.wild;
	let still = scarce.filter(({ until }) => until >= day);
	let [most] = [...hunted].sort((one, other) => other.count - one.count);
	let missing = most !== undefined && most.count >= WILD.many ? most.species : null;
	let left = hunted
		.filter(({ species }) => species !== missing)
		.map(({ count, species }) => ({ species, count: Math.floor(count * WILD.keeps) }))
		.filter(({ count }) => count > 0);
	if (missing !== null) {
		still.push({ species: missing, until: day + WILD.lasts - 1, isKnown: false });
	}
	return { wild: { ...economy.wild, hunted: left, scarce: still }, missing };
}

/** What multiplies today enough to fill a floor: the food of the kind that has just gone, now and then. */
export function multiplying(
	{ day, economy }: Pick<Progress, "day" | "economy">,
	missing: FoeSpecies | null,
	random: SeededRandom,
): ReadonlyArray<FoeSpecies> {
	let { forced } = economy.wild;
	if (missing === null || !random.bool(WILD.forces)) return [];
	return forced > 0 && day - forced < WILD.rests ? [] : foodOf(missing);
}

/** The kinds that keep away from the floors walked today, but for those the character has a job or a request to hunt. */
export function scarceFor({ day, economy, jobs, requests }: Progress): FoeSpecies[] {
	let goals = [jobs.taken?.goal, ...requests.taken.map(({ goal }) => goal)];
	let sought = goals.flatMap((goal) =>
		goal?.kind === "hunt" || goal?.kind === "bring" ? goal.species : [],
	);
	return economy.wild.scarce
		.filter(({ species, until }) => until >= day && !sought.includes(species))
		.map(({ species }) => species);
}

/** How much a foe of a species weighs in a fight. */
function weightOf(species: FoeSpecies, floor: number): number {
	let foe = createFoe(0, species, { x: 0, y: 0 }, { floor });
	return foe.life * powerOf(foe);
}

/** Who comes in the place of a kind: what it ate, or the one of the floor that weighs the most like it. */
export function standInFor(
	species: FoeSpecies,
	{
		floor,
		known,
		random,
		scarce,
	}: {
		floor: number;
		known: ReadonlySet<FoeSpecies>;
		random: SeededRandom;
		scarce: ReadonlyArray<FoeSpecies>;
	},
): FoeSpecies | null {
	let food = foodOf(species).filter((one) => known.has(one) && !scarce.includes(one));
	if (food.length > 0) return random.pick(food);
	let weight = weightOf(species, floor);
	let off = (one: FoeSpecies) => Math.abs(Math.log(weightOf(one, floor) / weight));
	let [nearest] = [...known]
		.filter((one) => !scarce.includes(one))
		.sort((one, other) => off(one) - off(other));
	return nearest ?? null;
}

/** What an adventurer has to say of a kind that keeps away, what the character has not heard first. */
export function scarcityFrom(
	{ wild }: Pick<EconomyProgress, "wild">,
	adventurer: AdventurerId,
	away: ReadonlyArray<AdventurerId> = [],
): Scarcity | null {
	let theirs = wild.scarce.filter(({ until }) => inTurn(until, away) === adventurer);
	return theirs.find(({ isKnown }) => !isKnown) ?? theirs[0] ?? null;
}

/** Notes that the character heard of a kind that keeps away. */
export function hearScarcity(economy: EconomyProgress, { species }: Scarcity): EconomyProgress {
	let scarce = economy.wild.scarce.map((one) =>
		one.species === species ? { ...one, isKnown: true } : one,
	);
	return { ...economy, wild: { ...economy.wild, scarce } };
}
