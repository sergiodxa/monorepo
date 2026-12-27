/**
 * What a playthrough keeps of its companions: who is hired, how well each one knows the character, and who
 * is resting. A save from before them reads as one where nobody was ever hired.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { GuildmateId } from "../guildmates/cast";
import type { PersonId, Progress } from "../types";

import { GUILDMATES } from "../guildmates/cast";

import { TRUST } from "./balance";

/** Somebody hired, from the advance until their trip ends or they go home. */
export interface Contract {
	who: GuildmateId;
	/** The coins of the advance, which dismissing them in the town gives back. */
	paid: number;
	/** The day they were hired on. */
	day: number;
	/** The request they came along for, which they do without charging; missing for whoever was hired. */
	guestOf?: string | undefined;
}

/** What the character has lived with their companions. */
export interface CompanyProgress {
	/** Who is hired now, in the order they were. */
	hired: Contract[];
	/** The trips finished with each one, which is what their trust is made of. */
	trips: { who: GuildmateId; count: number }[];
	/** Who was carried home: the day it was, and the first one they can be hired on again. */
	resting: { who: GuildmateId; from: number; until: number }[];
	/** What the companions are still owed of the crystals, always less than one. */
	owed: number;
	/** Whether this trip already had a boss beaten or a mission won, which is enough for their trust. */
	hasDeed: boolean;
}

/** The steps of trust, from somebody the character barely knows. */
export type TrustStep = 0 | 1 | 2 | 3;

/** The companions as a save keeps them. */
export const COMPANY_SCHEMA = s.object({
	hired: s.defaulted(
		s.array(
			s.object({
				who: s.enum_(GUILDMATES),
				paid: s.number(),
				day: s.number(),
				guestOf: s.optional(s.string()),
			}),
		),
		() => [],
	),
	trips: s.defaulted(s.array(s.object({ who: s.enum_(GUILDMATES), count: s.number() })), () => []),
	resting: s.defaulted(
		s.array(s.object({ who: s.enum_(GUILDMATES), from: s.number(), until: s.number() })),
		() => [],
	),
	owed: s.defaulted(s.number(), 0),
	hasDeed: s.defaulted(s.boolean(), false),
});

/** A playthrough where nobody was ever hired. */
export function noCompany(): CompanyProgress {
	return { hired: [], trips: [], resting: [], owed: 0, hasDeed: false };
}

/** What a question about the companions reads of a playthrough. */
export type WithCompany = Pick<Progress, "company">;

/** Whether somebody is hired. */
export function isHired({ company }: WithCompany, who: GuildmateId): boolean {
	return company.hired.some((one) => one.who === who);
}

/** Whether somebody comes because they asked for help, and so without charging. */
export function isGuest({ company }: WithCompany, who: PersonId): boolean {
	return company.hired.some((one) => one.who === who && one.guestOf !== undefined);
}

/** The trips finished with somebody. */
export function tripsWith({ company }: WithCompany, who: PersonId): number {
	return company.trips.find((one) => one.who === who)?.count ?? 0;
}

/** How much somebody trusts the character; a neighbor, as little as anybody at first. */
export function trustOf(progress: WithCompany, who: PersonId): TrustStep {
	let trips = tripsWith(progress, who);
	return TRUST.trips.filter((least) => trips >= least).length as TrustStep;
}
