/**
 * Who goes down with the character, as every screen reads them: the companions hired at the Guild and
 * somebody on their way to a floor. Whatever draws, tells or lights a button for them asks here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { PersonId, Vector } from "~/app/services/game/types";

import { KNEELING } from "~/app/services/game/companions/balance";
import { isParting } from "~/app/services/game/companions/escorts";
import { kneelingNear } from "~/app/services/game/companions/kneeling";
import { isMet } from "~/app/services/game/guildmates/others/fighting";

import type { Spoken } from "./spoken-lines";

/** Somebody on one knee: the seconds before they are carried home, and how far the character's help is. */
export interface Kneeling {
	left: number;
	lasts: number;
	/** From 0 up to 1, when they stand up. */
	help: number;
}

/** Somebody beside the character on a trip. */
export interface Fellow extends Vector {
	who: PersonId;
	/** What is left of their life, from 0 to 1. */
	life: number;
	/** How long they have been on one knee, or null while they stand. */
	kneel: Kneeling | null;
}

/** Everybody beside the character now, the companions first, as they joined; whoever is saying goodbye is on their own already. */
export function fellowsOf({ allies, helping }: Pick<Game, "allies" | "helping">): Fellow[] {
	return allies
		.filter((one) => one.mate !== null && !isParting(one))
		.map(({ action, life, mate, x, y }) => {
			let { who } = mate!;
			let help = helping !== null && helping.who === who ? helping.share : 0;
			let left = Math.max(0, KNEELING.lasts - action.time);
			let kneel = action.kind === "kneel" ? { left, lasts: KNEELING.lasts, help } : null;
			return { who, x, y, life, kneel };
		});
}

/** The ones who go with the character, whose faces the status shows: somebody met in their own fight goes with nobody. */
export function partyOf(game: Pick<Game, "allies" | "helping">): Fellow[] {
	let met = game.allies.filter(isMet).map(({ mate }) => mate.who);
	return fellowsOf(game).filter(({ who }) => !met.some((one) => one === who));
}

/** Whoever the button would help up now, the nearest of those within reach, or null. */
export function helpableOf(game: Game): Fellow | null {
	let who = kneelingNear(game)?.mate.who;
	return fellowsOf(game).find((one) => one.who === who) ?? null;
}

/** Whoever speaks now and what decides their words, or null in silence. */
export function speakerOf({ voices }: Pick<Game, "voices">): Spoken | null {
	return voices.now;
}

/** Whether somebody already left, so their words are the last thing of them. */
export function isGone(
	{ allies, people }: Pick<Game, "allies" | "people">,
	who: PersonId,
): boolean {
	return !allies.some(({ mate }) => mate?.who === who) && !people.some(({ id }) => id === who);
}

/** Where somebody is in the room, where they last spoke when they have just gone, or null. */
export function spotOf(game: Game, who: PersonId): Vector | null {
	let there = fellowsOf(game).find((one) => one.who === who);
	let { now } = game.voices;
	let said = now?.who === who ? now.at : null;
	return there ?? game.people.find(({ id }) => id === who) ?? said;
}
