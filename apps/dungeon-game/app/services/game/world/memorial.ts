/**
 * Everyone who lost their only life in this browser, one entry for each playthrough that ended. The browser
 * keeps it apart from the saved games and from the graves, so nothing that happens to those takes a
 * name off it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

import type { Game } from "../engine";
import type { LastBlow } from "../last-blow";
import type { Look } from "../look";
import type { Gear, GodId } from "../types";

import { levelOf } from "../growth/layers";
import { TRAPS } from "../last-blow";
import { GEAR, LOOK } from "../save";
import { GODS, SPECIES } from "../types";

import type { Grave } from "./types";

/**
 * Someone on the memorial. What an entry was kept without is null: a grave from before the memorial knows
 * the god, the floor and the day, and nothing else.
 */
export interface Departed {
	/** The playthrough, which has one entry however many times it is written. */
	run: string;
	/** The dungeon. */
	seed: number;
	/** The floor they fell on. */
	floor: number;
	/** The days they lived. */
	day: number;
	god: GodId | null;
	/** The deepest floor they stood on. */
	deepest: number | null;
	level: number | null;
	look: Look | null;
	gear: Gear | null;
	/** What landed the blow they fell to. */
	blow: LastBlow | null;
}

/** What every entry has. One without it says nothing about anybody. */
const CORE = s.object({ run: s.string(), seed: s.number(), floor: s.number(), day: s.number() });

const BLOW = s.variant("by", {
	foe: s.object({
		by: s.literal("foe"),
		id: s.number(),
		species: s.enum_(SPECIES),
		strong: s.boolean(),
		rare: s.boolean(),
		isChampion: s.boolean(),
	}),
	trap: s.object({ by: s.literal("trap"), trap: s.enum_(TRAPS) }),
});

/** Whoever has just fallen, as the memorial remembers them. */
export function departedFrom({ floor, lastBlow, progress, seed }: Game, look: Look): Departed {
	let { day, deepest, gear, god, growth, world } = progress;
	return {
		run: world.run,
		seed,
		floor,
		day,
		god,
		deepest: Math.max(deepest, floor),
		level: levelOf(growth),
		look,
		gear,
		blow: lastBlow,
	};
}

/** The entry of someone only their grave remembers. */
function departedOf({ day, floor, god, run, seed }: Grave): Departed {
	return {
		run,
		seed,
		floor,
		day,
		god,
		deepest: null,
		level: null,
		look: null,
		gear: null,
		blow: null,
	};
}

/** The entries as they were written, without looking into them; none when there is nothing to read. */
function entriesIn(stored: string | null): unknown[] {
	let parsed = wrap(() => JSON.parse(stored ?? "{}") as { entries?: unknown } | null);
	if (isFailure(parsed) || !Array.isArray(parsed.data?.entries)) return [];
	return parsed.data.entries;
}

/** The playthrough of an entry that has not been checked. */
function runOf(entry: unknown): unknown {
	return (entry as Partial<Departed> | null)?.run;
}

/** The graves without an entry, which are from before the memorial. */
function unwritten(entries: ReadonlyArray<unknown>, graves: ReadonlyArray<Grave>): Departed[] {
	let runs = new Set(entries.map(runOf));
	return graves.filter(({ run }) => !runs.has(run)).map(departedOf);
}

/**
 * Writes someone on the memorial, answering what to store. Entries this version cannot read stay as they
 * were, and the graves without one get theirs, since the next death in their dungeon replaces them.
 */
export function engrave(
	stored: string | null,
	departed: Departed,
	graves: ReadonlyArray<Grave>,
): string {
	let entries = entriesIn(stored);
	let isWritten = entries.some((entry) => runOf(entry) === departed.run);
	let older = unwritten(entries, graves).filter(({ run }) => run !== departed.run);
	return JSON.stringify({ entries: [...older, ...entries, ...(isWritten ? [] : [departed])] });
}

/** Reads one part of an entry, or null when it is missing or this version cannot tell what it is. */
async function partOf<Output>(
	schema: s.Schema<unknown, Output>,
	value: unknown,
): Promise<Output | null> {
	let read = await validate({ value } as Record<string, unknown>, s.object({ value: schema }));
	return isFailure(read) ? null : read.data.value;
}

/** Reads one entry with whatever it still says, or null when it says nothing about anybody. */
async function readEntry(entry: unknown): Promise<Departed | null> {
	let core = await partOf(CORE, entry);
	if (core === null) return null;
	let rest = entry as Record<string, unknown>;
	let [god, deepest, level, look, gear, blow] = await Promise.all([
		partOf(s.enum_(GODS), rest.god),
		partOf(s.number(), rest.deepest),
		partOf(s.number(), rest.level),
		partOf(LOOK, rest.look),
		partOf(GEAR, rest.gear),
		partOf(BLOW, rest.blow),
	]);
	return { ...core, god, deepest, level, look, gear, blow };
}

/** Everyone on the memorial, from the last one who fell, with the graves from before it at the end. */
export async function readMemorial(
	stored: string | null,
	graves: ReadonlyArray<Grave>,
): Promise<Departed[]> {
	let entries = entriesIn(stored);
	let read = await Promise.all(entries.map(readEntry));
	let written = read.filter((entry) => entry !== null);
	return [...unwritten(entries, graves), ...written].reverse();
}
