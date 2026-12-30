/**
 * What stirs in the dungeon: outbreaks of a species on a floor and rare foes seen for certain, from a
 * random stream of their own. Nothing here knows how long an outbreak will last: each day decides whether
 * it goes on, so no menu can tell. One with an accepted job lasts at least until the job's last day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { KingSpecies } from "../kings/kinds";
import type { FoeSpecies, Job } from "../types";

import { mostTogether } from "../foes/parties";
import { hasBoss, isCity } from "../world/strata";

import type { Account, EconomyProgress, Stirring } from "./state";

import { BOUNTY, CONTAINMENT, OUTBREAK_GROUP, STIRRINGS } from "./balance";
import { expeditions } from "./expedition";
import { takeToday } from "./taken";
import { wanderToday } from "./weekly";

/** What the economy asks of the dungeon. */
export interface Dungeon {
	/** The seed of the playthrough. */
	seed: number;
	/** The species that can wait on a floor. */
	speciesAt: (floor: number) => ReadonlyArray<FoeSpecies>;
	/** The kings that can take a floor; none without it. */
	kingsAt?: (floor: number) => ReadonlyArray<KingSpecies>;
	/** What multiplies the chance of an outbreak; 1 until the door to the Abyss opens. */
	unrest?: number;
	/** Whether an outbreak can reach any floor, as it does once the door is open. */
	isAnywhere?: boolean;
	/** The job the character has accepted, or null; an outbreak it is against waits for its last day. */
	job?: Pick<Job, "id" | "due"> | null;
	/** What has multiplied enough to fill a floor today, if there is one where it lives. */
	multiplied?: ReadonlyArray<FoeSpecies>;
}

/** The floors where something can stir: every one but a floor city and its boss's. */
function floorsNear(deepest: number, isAnywhere: boolean): number[] {
	let from = isAnywhere ? 1 : Math.max(1, deepest - STIRRINGS.above);
	let to = Math.max(1, deepest) + STIRRINGS.below;
	let floors = Array.from({ length: to - from + 1 }, (_, index) => from + index);
	return floors.filter((floor) => !isCity(floor) && !hasBoss(floor));
}

/** The id of the Guild's job against an outbreak. */
function jobIdOf({ id }: Stirring): string {
	return `contain-${id}`;
}

/**
 * Whether something ends today by itself. A rare foe somebody has reported waits for the character, and an
 * outbreak waits through the last day of the job accepted against it, so the job can always be done. A
 * wanderer has a calendar of its own, and a king stays until it falls.
 */
function endsToday(
	stirring: Stirring,
	{ day, job, random }: { day: number; job: Dungeon["job"]; random: SeededRandom },
): boolean {
	if (stirring.kind === "wanderer" || stirring.kind === "king") return false;
	let ends = random.bool(STIRRINGS[stirring.kind].ends);
	if (stirring.kind === "rare" && stirring.isKnown) return false;
	if (job?.id === jobIdOf(stirring) && day <= job.due) return false;
	return ends && day - stirring.since >= STIRRINGS.least;
}

/** Passes a day: what is over fades, and something new may begin, away from the floor of a wanderer or of a king. */
export function stirToday(
	account: Account,
	{
		isAnywhere = false,
		job = null,
		kingsAt = () => [],
		multiplied = [],
		seed,
		speciesAt,
		unrest = 1,
	}: Dungeon,
): { stirrings: Stirring[]; begun: Stirring[] } {
	let { day, deepest } = account;
	let stream = createRandom(seed).derive(`stirrings-${day}`);
	let { begun, stirrings } = wanderToday(account, seed);
	let left = stirrings.filter(
		(one) => !endsToday(one, { day, job, random: stream.derive(one.id) }),
	);
	let calm = left
		.filter(({ kind }) => kind === "wanderer" || kind === "king")
		.map(({ floor }) => floor);
	if (day < STIRRINGS.first || deepest < 1) return { stirrings: left, begun };
	for (let kind of ["outbreak", "rare"] as const) {
		let random = stream.derive(kind);
		let chance = STIRRINGS[kind].begins * (kind === "outbreak" ? unrest : 1);
		let isByChance = random.bool(Math.min(1, chance));
		let near = floorsNear(deepest, isAnywhere && kind === "outbreak");
		let going = left.filter((one) => one.kind === kind && near.includes(one.floor));
		let free = near.filter((floor) => {
			return !calm.includes(floor) && going.every((one) => one.floor !== floor);
		});
		let fed = (floor: number) => speciesAt(floor).filter((one) => multiplied.includes(one));
		let crowded = kind === "outbreak" ? free.filter((floor) => fed(floor).length > 0) : [];
		if (!isByChance && crowded.length === 0) continue;
		if (going.length >= STIRRINGS.atOnce || free.length === 0) continue;
		let floor = random.pick(crowded.length > 0 ? crowded : free);
		let species = random.pick(crowded.length > 0 ? fed(floor) : speciesAt(floor));
		let id = `${kind}-${day}`;
		begun.push({ id, kind, floor, species, since: day, isKnown: false, isPosted: false });
	}
	let all = [...left, ...begun.filter((one) => !left.includes(one))];
	let taken = takeToday(account, { kingsAt, random: stream.derive("king"), stirrings: all });
	if (taken === null) return { stirrings: all, begun };
	return { stirrings: [...all, taken], begun: [...begun, taken] };
}

/** The outbreak on a floor, or null; the dungeon fills its rooms with that species. */
export function outbreakOn({ stirrings }: EconomyProgress, floor: number): Stirring | null {
	return stirrings.find((one) => one.kind === "outbreak" && one.floor === floor) ?? null;
}

/** The rare foe somebody saw or will see on a floor, or null; the floor holds one until it falls. */
export function rareOn({ stirrings }: EconomyProgress, floor: number): Stirring | null {
	return stirrings.find((one) => one.kind === "rare" && one.floor === floor) ?? null;
}

/** The foes of a room during an outbreak: all of its species, in the largest group it can come in. */
export function outbreakGroup(species: FoeSpecies, usual: number): FoeSpecies[] {
	if (usual === 0) return [];
	let { more, most, times } = OUTBREAK_GROUP;
	let length = Math.min(most, usual + more, mostTogether(species) * times);
	return Array.from({ length }, () => species);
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

/** The Guild's jobs against the outbreaks and the king it knows of, one for each, beside the ones of its board. */
export function containmentJobs({ day, deepest, economy }: Account): Job[] {
	return economy.stirrings
		.filter(({ floor, isPosted, kind }) => {
			let isUrgent = kind === "outbreak" || kind === "king";
			return isUrgent && !isPosted && floor <= Math.max(1, deepest);
		})
		.map((one) => ({
			id: jobIdOf(one),
			goal: {
				kind: "hunt",
				species: one.species,
				count: one.kind === "king" ? 1 : preyCount(one.floor, CONTAINMENT),
			},
			pay: expeditions(one.kind === "king" ? BOUNTY.pay : CONTAINMENT.pay, one.floor),
			due: day + CONTAINMENT.days,
		}));
}

/** The outbreak, or the king, a job of {@link containmentJobs} is against, or null for any other job. */
export function outbreakOfJob(
	{ stirrings }: EconomyProgress,
	job: Pick<Job, "id">,
): Stirring | null {
	return stirrings.find((one) => jobIdOf(one) === job.id) ?? null;
}

/** Notes that the character took the job against an outbreak, which is offered once and tells of it. */
export function takeContainment(economy: EconomyProgress, job: Pick<Job, "id">): EconomyProgress {
	let taken = outbreakOfJob(economy, job);
	let stirrings = economy.stirrings.map((one) =>
		one === taken ? { ...one, isPosted: true, isKnown: true } : one,
	);
	return { ...economy, stirrings };
}
