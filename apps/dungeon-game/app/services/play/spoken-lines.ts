/**
 * The words over somebody's head during a trip: the lines of each companion and of whoever is being taken to
 * a floor, by the moment that brings them up, said in turn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { PersonId } from "~/app/services/game/types";

import { isGuildmate } from "~/app/services/game/guildmates/cast";

/** How many lines a companion has for each moment. */
export const COMPANION_LINES = {
	joined: 2,
	style: 3,
	boss: 2,
	"team-blow": 3,
	"hero-hurt": 2,
	kneeling: 2,
	helped: 2,
	leaving: 2,
} as const;

/** How many lines somebody being taken to a floor has for each moment. */
export const ESCORT_LINES = {
	joined: 2,
	dark: 2,
	style: 2,
	"foe-near": 2,
	boss: 2,
	"hero-hurt": 2,
	hurt: 2,
	kneeling: 2,
	helped: 2,
	arriving: 2,
	leaving: 2,
} as const;

/** A moment somebody may speak in. */
export type LineMoment = keyof typeof COMPANION_LINES | keyof typeof ESCORT_LINES;

/** The names of the lines of a moment, in the order they are said. */
const LINE_KEYS = ["first", "second", "third"] as const;

/** Who speaks, about what, and how many times anybody spoke before them on the trip. */
export interface Spoken {
	who: PersonId;
	moment: LineMoment;
	turn: number;
}

/** What somebody says in a moment, or null when they have nothing to say in it. */
export function lineOf(t: I18n["t"], { moment, turn, who }: Spoken): string | null {
	let isCompanion = isGuildmate(who);
	let counts: Partial<Record<LineMoment, number>> = isCompanion ? COMPANION_LINES : ESCORT_LINES;
	let count = counts[moment];
	if (count === undefined || who === "neighbor-3") return null;
	let place = isCompanion ? `companions.${who}` : `requests.escorts.${who}.lines`;
	let key = `${place}.${moment}.${LINE_KEYS[turn % count]!}`;
	return t(key as "companions.adventurer-1.joined.first");
}
