/**
 * What a playthrough keeps of its town: who was helped and when, the last feast the character ate at, the
 * things somebody collects, and what the neighbors already said.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Spot } from "../requests/state";
import type { Townsperson } from "../types";

import { ASKERS } from "../requests/tales";

import { KEEPSAKES } from "./balance";

/** The things people collect, in the order they are asked for. */
export const KEEPSAKE_IDS = ["bells", "plates", "lamps"] as const;

/** A set of things of one kind. */
export type KeepsakeId = (typeof KEEPSAKE_IDS)[number];

/** The places somebody opens in the town. */
export const PLACE_IDS = ["kitchen", "barber"] as const;

/** One of those places. */
export type PlaceId = (typeof PLACE_IDS)[number];

/** A place somebody decided to open. */
export interface TownPlace {
	id: PlaceId;
	/** The day it opens. */
	day: number;
	/** Whether the character was told that it did. */
	isTold: boolean;
}

/** How a fight was won, from what is told first to what is told last. */
export const MANNERS = ["barely", "unhurt", "together", "quick"] as const;

/** A way a fight was won. */
export type Manner = (typeof MANNERS)[number];

/** The stages of the inn there is something to tell about. */
export const INN_NEWS = ["repairs", "open", "lit"] as const;

/** A set the character said yes to. */
export interface KeepsakeHunt {
	set: KeepsakeId;
	/** How many were found. */
	found: number;
	/** Where the next one waits, or null once they are all found. */
	next: (Spot & { floor: number }) | null;
}

/** The last fight worth a comment. */
export interface Deed {
	day: number;
	floor: number;
	manners: Manner[];
	/** How many neighbors brought it up. */
	told: number;
}

/** The last time the character fell, with what people have yet to say about it. */
export interface Fall {
	/** The day they woke up on. */
	day: number;
	floor: number;
	words: string[];
}

/** What a playthrough keeps of its town. */
export interface NeighborhoodProgress {
	/** Whoever the character helped, each with the last day they did, the latest one last. */
	helped: { who: Townsperson; day: number }[];
	/** The day of the last feast the character ate at, or 0. */
	ate: number;
	/** The sets that are whole and in sight. */
	whole: KeepsakeId[];
	hunt: KeepsakeHunt | null;
	/** The first day somebody may ask for another set. */
	since: number;
	deed: Deed | null;
	/** What the neighbors already said of a fight, as `person/manner`. */
	remarks: string[];
	fall: Fall | null;
	/** The last things people had to say after a fall, the newest last. */
	consoled: string[];
	places: TownPlace[];
	/** The day of the last dish of the kitchen, or 0. */
	dined: number;
	/** The stages of the inn already told. */
	inn: (typeof INN_NEWS)[number][];
}

/** The town of a new playthrough. */
export function newNeighborhood(): NeighborhoodProgress {
	return {
		helped: [],
		ate: 0,
		whole: [],
		hunt: null,
		since: 0,
		deed: null,
		remarks: [],
		fall: null,
		consoled: [],
		places: [],
		dined: 0,
		inn: [],
	};
}

const WHOLE = s
	.number()
	.refine((value) => Number.isInteger(value) && value >= 0, "Always whole, and never negative");

const SET = s.enum_(KEEPSAKE_IDS);

/** How the town of a save is read; one from before it changed with time has nothing to tell. */
export const NEIGHBORHOOD_SCHEMA = s.defaulted(
	s.object({
		helped: s.array(s.object({ who: s.enum_(ASKERS), day: WHOLE })),
		ate: WHOLE,
		whole: s.array(SET),
		hunt: s.nullable(
			s.object({
				set: SET,
				found: WHOLE.refine((found) => found <= KEEPSAKES.count, "No more than there are"),
				next: s.nullable(s.object({ floor: WHOLE, room: WHOLE, x: s.number(), y: s.number() })),
			}),
		),
		since: WHOLE,
		deed: s.nullable(
			s.object({
				day: WHOLE,
				floor: WHOLE,
				manners: s.array(s.enum_(MANNERS)),
				told: WHOLE,
			}),
		),
		remarks: s.array(s.string()),
		fall: s.defaulted(
			s.nullable(s.object({ day: WHOLE, floor: WHOLE, words: s.array(s.string()) })),
			null,
		),
		consoled: s.defaulted(s.array(s.string()), () => []),
		places: s.defaulted(
			s.array(s.object({ id: s.enum_(PLACE_IDS), day: WHOLE, isTold: s.boolean() })),
			() => [],
		),
		dined: s.defaulted(WHOLE, 0),
		inn: s.array(s.enum_(INN_NEWS)),
	}),
	newNeighborhood,
);
