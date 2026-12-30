/**
 * What a playthrough keeps of the other adventurers met below: who was found where today, who is on the way home,
 * and what each one still has to say about it. A save from before them reads as one where nobody was ever met.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { GuildmateId } from "../cast";

import { GUILDMATES } from "../cast";

/** The ways to come across somebody: what they left, a fight they are in, or hurt and waiting. */
export const MEETINGS = ["trace", "fight", "hurt"] as const;

/** One of those ways. */
export type Meeting = (typeof MEETINGS)[number];

/** What somebody leaves on their way: a fire gone out, a note, or a bundle. */
export const TRACES = ["fire", "note", "bundle"] as const;

/** One of those things. */
export type Trace = (typeof TRACES)[number];

/** What somebody can bring up later in the town: a note that was read, a fight, or the way home. */
export const REMEMBERED = ["note", "fight", "home"] as const;

/** One of those. */
export type Remembered = (typeof REMEMBERED)[number];

/**
 * How far a meeting has gone: still to be come across, seen and left for now, on the way home with the character,
 * or over.
 */
export const STAGES = ["waiting", "seen", "walking", "over"] as const;

/** Somebody met on a floor, or what they left there. */
export interface Sighting {
	kind: Meeting;
	who: GuildmateId;
	/** What they left, for a trace. */
	trace?: Trace | undefined;
	floor: number;
	/** The day it was put there. */
	day: number;
	room: number;
	x: number;
	y: number;
	stage: (typeof STAGES)[number];
}

/** What the character has lived with them below. */
export interface OthersProgress {
	/** One at most for each floor. */
	sightings: Sighting[];
	/** What each one has yet to say about it, from the oldest. */
	owed: { who: GuildmateId; about: Remembered }[];
	/** Whoever the character helped or read of, who is no stranger any more. */
	met: GuildmateId[];
	/** How many came home hurt with the character. */
	saved: number;
	/** The last day of each kind of meeting. */
	last: Record<Meeting, number>;
}

/** Nobody met yet. The days are far back, so nothing has to wait for the first one. */
export function noOthers(): OthersProgress {
	return {
		sightings: [],
		owed: [],
		met: [],
		saved: 0,
		last: { trace: -99, fight: -99, hurt: -99 },
	};
}

const DAY = s.defaulted(s.number(), -99);

/** The others as a save keeps them. */
export const OTHERS_SCHEMA = s.object({
	sightings: s.array(
		s.object({
			kind: s.enum_(MEETINGS),
			who: s.enum_(GUILDMATES),
			trace: s.optional(s.enum_(TRACES)),
			floor: s.number(),
			day: s.number(),
			room: s.number(),
			x: s.number(),
			y: s.number(),
			stage: s.enum_(STAGES),
		}),
	),
	owed: s.array(s.object({ who: s.enum_(GUILDMATES), about: s.enum_(REMEMBERED) })),
	met: s.array(s.enum_(GUILDMATES)),
	saved: s.number(),
	last: s.object({ trace: DAY, fight: DAY, hurt: DAY }),
});

/** What a question about them reads of a playthrough. */
interface WithOthers {
	guildmates: { others: OthersProgress };
}

/** Whether a meeting keeps somebody below: a trace is only of whoever has already gone. */
export function isPresent({ kind, stage }: Sighting): boolean {
	return kind !== "trace" && stage !== "over";
}

/** Whoever is below now, fighting, hurt or on the way home, and so nowhere else. */
export function othersBelow({ guildmates }: WithOthers): GuildmateId[] {
	return guildmates.others.sightings.filter(isPresent).map(({ who }) => who);
}

/** The meeting of a floor, or null on one without any left. */
export function sightingOn({ guildmates }: WithOthers, floor: number): Sighting | null {
	let { sightings } = guildmates.others;
	return sightings.find((one) => one.floor === floor && one.stage !== "over") ?? null;
}

/** Whoever is on the way home with the character, or null. */
export function walkingHome({ guildmates }: WithOthers): Sighting | null {
	return guildmates.others.sightings.find(({ stage }) => stage === "walking") ?? null;
}
