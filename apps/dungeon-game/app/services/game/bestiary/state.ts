/**
 * What the bestiary of a playthrough keeps: where each kind of foe was met and how many fell, the ones
 * somebody asked for before they were ever seen, and the foes with a name that were beaten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Title } from "../rivals/titles";
import type { FoeSpecies, Progress } from "../types";
import type { WorldProgress } from "../world/types";

import { BOSS_OF } from "../foes/bosses";
import { TITLE_SCHEMA } from "../rivals/titles";
import { SPECIES } from "../types";
import { DEPTHS } from "../world/balance";
import { bossRuleOf } from "../world/dungeon";

import { BESTIARY } from "./balance";

/** Some floors in a row, both ends included. */
export interface Span {
	from: number;
	to: number;
}

/** What is known of a kind of foe. */
export interface BestiaryPage {
	species: FoeSpecies;
	/** Every floor it was met on, from the highest; empty for one an older playthrough only left a trace of. */
	met: Span[];
	beaten: number;
	/** How many of those had more to them: champions, rivals and the ones somebody asked about. */
	champions: number;
}

/** How a foe came to have a name. */
export const NAMED_KINDS = ["rival", "wanted", "wanderer"] as const;

/** One of those. */
export type NamedKind = (typeof NAMED_KINDS)[number];

/** A foe with a name that fell. */
export interface FallenFoe {
	kind: NamedKind;
	/** Its name, or null for a wanderer, whose species is its name. */
	name: string | null;
	/** What it was called besides its name, when it had earned that. */
	title?: Title | undefined;
	species: FoeSpecies;
	floor: number;
	/** How many times it had beaten the character. */
	wins: number;
	/** The day it fell, or null when nobody wrote it down. */
	day: number | null;
}

/** The bestiary of a playthrough. */
export interface Bestiary {
	/** The kinds met, in the order they were. */
	pages: BestiaryPage[];
	/** The kinds somebody asked for, met or not. */
	asked: FoeSpecies[];
	/** The latest foes with a name that fell, the newest first. */
	fallen: FallenFoe[];
	/** How many times each foe with a name still standing beat the character, by its id. */
	wins: { who: string; times: number }[];
}

const WHOLE = s
	.number()
	.refine((value) => Number.isInteger(value) && value >= 0, "Always whole, and never negative");

/** How the bestiary of a save is read. */
export const BESTIARY_SCHEMA = s.object({
	pages: s.array(
		s.object({
			species: s.enum_(SPECIES),
			met: s.array(s.object({ from: WHOLE, to: WHOLE })),
			beaten: WHOLE,
			champions: WHOLE,
		}),
	),
	asked: s.array(s.enum_(SPECIES)),
	fallen: s.array(
		s.object({
			kind: s.enum_(NAMED_KINDS),
			name: s.nullable(s.string()),
			title: s.optional(TITLE_SCHEMA),
			species: s.enum_(SPECIES),
			floor: WHOLE,
			wins: WHOLE,
			day: s.nullable(WHOLE),
		}),
	),
	wins: s.array(s.object({ who: s.string(), times: WHOLE })),
});

/** The bestiary of a new playthrough: empty. */
export function newBestiary(): Bestiary {
	return { pages: [], asked: [], fallen: [], wins: [] };
}

/** The page of a kind of foe, or null while it has not been met. */
export function pageOf({ pages }: Bestiary, species: FoeSpecies): BestiaryPage | null {
	return pages.find((page) => page.species === species) ?? null;
}

/** Adds a floor to some spans, joining the ones it brings together. */
export function withFloor(spans: ReadonlyArray<Span>, floor: number): Span[] {
	let sorted = [...spans, { from: floor, to: floor }].sort((one, other) => one.from - other.from);
	let joined: Span[] = [];
	for (let { from, to } of sorted) {
		let last = joined.at(-1);
		if (last !== undefined && from <= last.to + 1) last.to = Math.max(last.to, to);
		else joined.push({ from, to });
	}
	return joined;
}

/** Writes down a kind of foe, with the floor it was met on when there is one to tell. */
export function meetSpecies(
	bestiary: Bestiary,
	species: FoeSpecies,
	floor: number | null,
): BestiaryPage {
	let page = pageOf(bestiary, species);
	if (page === null) {
		page = { species, met: [], beaten: 0, champions: 0 };
		bestiary.pages.push(page);
	}
	if (floor !== null) page.met = withFloor(page.met, floor);
	return page;
}

/** Writes down that somebody asked for a kind of foe, which gives it a drawing and a name and nothing else. */
export function askFor({ asked }: Bestiary, species: FoeSpecies): void {
	if (!asked.includes(species)) asked.push(species);
}

/** Adds a foe with a name to the ones beaten, letting the oldest go. */
export function noteFallen(bestiary: Bestiary, foe: FallenFoe): void {
	bestiary.fallen = [foe, ...bestiary.fallen].slice(0, BESTIARY.fallen);
}

/** What an older playthrough kept that proves which foes it met. */
type Proof = Pick<Progress, "findings" | "jobs" | "requests" | "rivals"> & { world: WorldProgress };

/**
 * The bestiary of a playthrough from before there was one, with what its save proves and nothing more: a
 * boss that fell, what a hit told, the rivals that wait, and what was asked for.
 */
export function bestiaryFrom(
	seed: number,
	{ findings, jobs, requests, rivals, world }: Proof,
): Bestiary {
	let bestiary = newBestiary();
	for (let { species } of findings) meetSpecies(bestiary, species, null);
	for (let { floor } of world.bosses) {
		meetSpecies(bestiary, BOSS_OF[bossRuleOf(seed, floor, world)], floor).beaten++;
	}
	for (let species of world.trophies) {
		let page = meetSpecies(bestiary, species, null);
		page.beaten = Math.max(1, page.beaten);
	}
	if (world.story.guardian !== "unmet") {
		let page = meetSpecies(bestiary, "forerunner", DEPTHS.last);
		if (world.story.guardian === "home") page.beaten = 1;
	}
	for (let { floor, species } of rivals.waiting) meetSpecies(bestiary, species, floor);
	let { taken } = jobs;
	if (taken?.goal.kind === "hunt") {
		let { species } = taken.goal;
		askFor(bestiary, species);
		if (taken.done > 0) {
			let page = meetSpecies(bestiary, species, null);
			page.beaten = Math.max(page.beaten, taken.done);
		}
	}
	for (let { floor, goal, isDone } of requests.taken) {
		if (goal.kind !== "foe") continue;
		let { name, species, title } = goal;
		askFor(bestiary, species);
		if (!isDone) continue;
		let page = meetSpecies(bestiary, species, floor);
		page.beaten++;
		page.champions++;
		noteFallen(bestiary, { kind: "wanted", name, title, species, floor, wins: 0, day: null });
	}
	return bestiary;
}
