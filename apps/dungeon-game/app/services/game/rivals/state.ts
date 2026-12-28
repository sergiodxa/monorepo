/**
 * What a playthrough remembers of its rivals: the foes that beat the character, each with its name, the
 * floor it waits on and what it took. That list is the only place what they hold exists in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { FoeSpecies, Item, Vector } from "../types";

import { isBoss } from "../foes/bosses";
import { isLone } from "../foes/guardian";
import { SPECIES } from "../types";

import type { Title } from "./titles";

import { RIVALS } from "./balance";
import { TITLE_SCHEMA } from "./titles";

/** How many times a rival has beaten the character, which stops counting at the last rank. */
export type Rank = 1 | 2 | 3;

/** What a rival took from the character. */
export interface Holding {
	/** The value of the crystals, and how many they are. */
	crystals: number;
	count: number;
	items: Item[];
}

/** A foe that beat the character. */
export interface Rival extends Vector {
	/** The same for as long as it waits, and never used again in the playthrough. */
	id: string;
	name: string;
	/** What it earned by beating the character again; the first time gives it only a name. */
	title?: Title | undefined;
	species: FoeSpecies;
	/** Where the character fell, which it waits as close to as it can. */
	floor: number;
	room: number;
	rank: Rank;
	/** What else it does in a fight, by name; empty for one that fights as its species does, as all do but the veterans. */
	traits: string[];
	holds: Holding;
}

/** The rivals of a playthrough. */
export interface RivalLog {
	/** How many there have ever been, which gives each its own name. */
	made: number;
	/** The ones still waiting, from the oldest. */
	waiting: Rival[];
}

/** What a fall left with a rival, or what beating one gave back, for the page to tell. */
export interface RivalNews extends Pick<Rival, "floor" | "name" | "rank" | "species" | "title"> {
	/** What this is about: what it has just taken, everything it holds, or what came back. */
	holds: Holding;
	/** Whether it has just beaten the character again and grown, which gives it a new title. */
	hasGrown?: true;
	/** The rival that went away to make room for it, and the floor where it left what it held. */
	gone?: Pick<Rival, "floor" | "name">;
}

/** Nothing taken. */
export function nothing(): Holding {
	return { crystals: 0, count: 0, items: [] };
}

/** The rivals of a new playthrough: none. */
export function noRivals(): RivalLog {
	return { made: 0, waiting: [] };
}

/**
 * The foes that never become a rival, each because there is a single one of it with a place of its own, or because it never fights.
 * This is the only list: a species that has to stay out of it is named here.
 */
const NEVER: ReadonlySet<FoeSpecies> = new Set(
	SPECIES.filter((species) => {
		return isBoss(species) || isLone(species) || species === "golden-slime";
	}),
);

/** Whether a species can stay on its floor as a rival. */
export function canBeRival(species: FoeSpecies): boolean {
	return !NEVER.has(species);
}

/** How the rivals of a save are read, with items in the shape the rest of the save gives them. */
export function rivalsSchema(item: s.Schema<unknown, Item>): s.Schema<unknown, RivalLog> {
	let count = s.number().refine((value) => value >= 0, "Never less than nothing");
	let whole = count.refine(Number.isInteger, "Always whole");
	let rival = s.object({
		id: s.string(),
		name: s.string(),
		title: s.optional(TITLE_SCHEMA),
		species: s.enum_(SPECIES).refine(canBeRival, "Never a rival"),
		floor: whole,
		room: whole,
		x: s.number(),
		y: s.number(),
		rank: s.enum_([1, 2, 3] as const),
		traits: s.defaulted(s.array(s.string()), () => []),
		holds: s.object({ crystals: count, count: whole, items: s.array(item) }),
	});
	let waiting = s.array(rival).refine((all) => all.length <= RIVALS.most, "Too many");
	return s.defaulted(s.object({ made: whole, waiting }), noRivals);
}
