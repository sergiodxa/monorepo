/**
 * The words over somebody's head during a trip: the lines of each companion and of whoever is being taken to
 * a floor, by the moment that brings them up, said in turn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { PersonId } from "~/app/services/game/types";

import { isCompanion } from "~/app/services/game/companions/cast";
import { isGuildmate } from "~/app/services/game/guildmates/cast";

/** How many lines a companion has for each moment. */
export const COMPANION_LINES = {
	joined: 2,
	style: 3,
	boss: 2,
	"team-blow": 3,
	"hero-hurt": 2,
	"worn-armor": 2,
	"worn-weapon": 2,
	"last-potion": 2,
	kneeling: 2,
	helped: 2,
	leaving: 2,
} as const;

/** How many the one who went before has, who also speaks in the places without foes and at the last door. */
export const FORERUNNER_LINES = { ...COMPANION_LINES, camp: 3, door: 2 } as const;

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

/** The moments of an adventurer met below, each with one line of its own. */
export const MET_MOMENTS = ["call", "thanks", "rescued", "foe-near", "hurt"] as const;

/** One of those moments. */
type MetMoment = (typeof MET_MOMENTS)[number];

/** Whether a moment is only for an adventurer met below, when one of the Guild speaks. */
function isMetMoment(moment: LineMoment): moment is MetMoment {
	return (MET_MOMENTS as ReadonlyArray<LineMoment>).includes(moment);
}

/** A moment somebody may speak in. */
export type LineMoment = keyof typeof FORERUNNER_LINES | keyof typeof ESCORT_LINES | MetMoment;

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
	if (isGuildmate(who) && isMetMoment(moment)) {
		return t(`guildmates.below.people.${who}.${moment}`);
	}
	let isHired = isCompanion(who);
	let own = who === "noa" ? FORERUNNER_LINES : COMPANION_LINES;
	let counts: Partial<Record<LineMoment, number>> = isHired ? own : ESCORT_LINES;
	let count = counts[moment];
	if (count === undefined || who === "neighbor-3") return null;
	let place = isHired ? `companions.${who}` : `requests.escorts.${who}.lines`;
	let key = `${place}.${moment}.${LINE_KEYS[turn % count]!}`;
	return t(key as "companions.adventurer-1.joined.first");
}
