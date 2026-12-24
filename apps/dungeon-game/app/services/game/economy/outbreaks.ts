/**
 * What stirs in the dungeon: outbreaks of a species on a floor and rare foes seen for certain, from a
 * random stream of their own. Nothing here knows how long an outbreak will last: each day decides whether
 * it goes on, so no menu can tell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { FoeSpecies, Job } from "../types";

import { hasBoss, isCity } from "../world/strata";

import type { Account, EconomyProgress, Stirring } from "./state";

import { CONTAINMENT, OUTBREAK_GROUP, STIRRINGS } from "./balance";
import { expeditions } from "./expedition";

/** What the economy asks of the dungeon. */
export interface Dungeon {
	/** The seed of the playthrough. */
	seed: number;
	/** The species that can wait on a floor. */
	speciesAt: (floor: number) => ReadonlyArray<FoeSpecies>;
	/** What multiplies the chance of an outbreak; 1 until the door to the Abyss opens. */
	unrest?: number;
	/** Whether an outbreak can reach any floor, as it does once the door is open. */
	isAnywhere?: boolean;
}

/** The floors where something can stir: every one but a floor city and its boss's. */
function floorsNear(deepest: number, isAnywhere: boolean): number[] {
	let from = isAnywhere ? 1 : Math.max(1, deepest - STIRRINGS.above);
	let to = Math.max(1, deepest) + STIRRINGS.below;
	let floors = Array.from({ length: to - from + 1 }, (_, index) => from + index);
	return floors.filter((floor) => !isCity(floor) && !hasBoss(floor));
}

/** Whether something ends today by itself. A rare foe somebody has reported waits for the character. */
function endsToday(stirring: Stirring, day: number, random: SeededRandom): boolean {
	let ends = random.bool(STIRRINGS[stirring.kind].ends);
	if (stirring.kind === "rare" && stirring.isKnown) return false;
	return ends && day - stirring.since >= STIRRINGS.least;
}

/** Passes a day: what is over fades, and something new may begin. */
export function stirToday(
	{ day, deepest, economy }: Account,
	{ isAnywhere = false, seed, speciesAt, unrest = 1 }: Dungeon,
): { stirrings: Stirring[]; begun: Stirring[] } {
	let stream = createRandom(seed).derive(`stirrings-${day}`);
	let left = economy.stirrings.filter((one) => !endsToday(one, day, stream.derive(one.id)));
	let begun: Stirring[] = [];
	if (day < STIRRINGS.first || deepest < 1) return { stirrings: left, begun };
	for (let kind of ["outbreak", "rare"] as const) {
		let random = stream.derive(kind);
		let chance = STIRRINGS[kind].begins * (kind === "outbreak" ? unrest : 1);
		if (!random.bool(Math.min(1, chance))) continue;
		let near = floorsNear(deepest, isAnywhere && kind === "outbreak");
		let going = left.filter((one) => one.kind === kind && near.includes(one.floor));
		let free = near.filter((floor) => going.every((one) => one.floor !== floor));
		if (going.length >= STIRRINGS.atOnce || free.length === 0) continue;
		let floor = random.pick(free);
		let species = random.pick(speciesAt(floor));
		let id = `${kind}-${day}`;
		begun.push({ id, kind, floor, species, since: day, isKnown: false, isPosted: false });
	}
	return { stirrings: [...left, ...begun], begun };
}

/** The outbreak on a floor, or null; the dungeon fills its rooms with that species. */
export function outbreakOn({ stirrings }: EconomyProgress, floor: number): Stirring | null {
	return stirrings.find((one) => one.kind === "outbreak" && one.floor === floor) ?? null;
}

/** The rare foe somebody saw or will see on a floor, or null; the floor holds one until it falls. */
export function rareOn({ stirrings }: EconomyProgress, floor: number): Stirring | null {
	return stirrings.find((one) => one.kind === "rare" && one.floor === floor) ?? null;
}

/** The foes of a room during an outbreak: all of its species, and more of them than usual. */
export function outbreakGroup(species: FoeSpecies, usual: number): FoeSpecies[] {
	let more = Math.min(OUTBREAK_GROUP.most, usual + OUTBREAK_GROUP.more);
	return Array.from({ length: usual === 0 ? 0 : Math.max(usual, more) }, () => species);
}

/** Ends the outbreak of a floor, once its last foe has fallen. */
export function containOutbreak(economy: EconomyProgress, floor: number): EconomyProgress {
	let over = outbreakOn(economy, floor);
	return { ...economy, stirrings: economy.stirrings.filter((one) => one !== over) };
}

/** Takes a reported rare foe off a floor, once one of its species and color has fallen there. */
export function defeatRare(
	economy: EconomyProgress,
	floor: number,
	species: FoeSpecies,
): EconomyProgress {
	let over = rareOn(economy, floor);
	if (over?.species !== species) return economy;
	return { ...economy, stirrings: economy.stirrings.filter((one) => one !== over) };
}

/** The foes a hunt asks for, more for a character who goes deeper. */
export function preyCount(
	floor: number,
	{ count, moreEvery }: { count: number; moreEvery: number },
) {
	return count + Math.floor(floor / moreEvery);
}

/** The Guild's jobs against the outbreaks it knows of, one for each, beside the ones of its board. */
export function containmentJobs({ day, deepest, economy }: Account): Job[] {
	return economy.stirrings
		.filter((one) => one.kind === "outbreak" && !one.isPosted && one.floor <= Math.max(1, deepest))
		.map(({ floor, id, species }) => ({
			id: `contain-${id}`,
			goal: { kind: "hunt", species, count: preyCount(floor, CONTAINMENT) },
			pay: expeditions(CONTAINMENT.pay, floor),
			due: day + CONTAINMENT.days,
		}));
}

/** The outbreak a job of {@link containmentJobs} is against, or null for any other job. */
export function outbreakOfJob(
	{ stirrings }: EconomyProgress,
	job: Pick<Job, "id">,
): Stirring | null {
	return stirrings.find((one) => `contain-${one.id}` === job.id) ?? null;
}

/** Notes that the character took the job against an outbreak, which is offered once and tells of it. */
export function takeContainment(economy: EconomyProgress, job: Pick<Job, "id">): EconomyProgress {
	let taken = outbreakOfJob(economy, job);
	let stirrings = economy.stirrings.map((one) =>
		one === taken ? { ...one, isPosted: true, isKnown: true } : one,
	);
	return { ...economy, stirrings };
}
