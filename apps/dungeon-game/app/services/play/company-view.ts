/**
 * Who goes down with the character, as every screen reads them: the companions hired at the Guild and
 * somebody on their way to a floor. Whatever draws, tells or lights a button for them asks here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { PersonId, Vector } from "~/app/services/game/types";

import type { Spoken } from "./company-words";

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

/** Somebody hired, as the fight keeps them among the allies. */
export interface Hired extends Vector {
	life: number;
	action: { kind: string; time: number };
	mate: { who: GuildmateId };
}

/** What a game with somebody in it adds to one where the character is alone. */
export interface WithFellows {
	/** Whom the character is helping up, and how far along it is, from 0 to 1. */
	helping?: { who: PersonId; share: number } | null;
	/** The neighbor on their way to a floor. */
	escort?: Fellow | null;
}

/** The seconds somebody holds out on one knee, and how near the hand that helps them up is, in pixels. */
const KNEE = { lasts: 20, near: 28 } as const;

/** Whether one of the allies is somebody hired; the ones a spell calls have no name. */
function isHired(ally: object): ally is Hired {
	return "mate" in ally && ally.mate !== null;
}

/** Everybody beside the character now, the companions first. */
export function fellowsOf(game: Pick<Game, "allies"> & WithFellows): ReadonlyArray<Fellow> {
	let { escort = null, helping = null } = game;
	let allies: ReadonlyArray<object> = game.allies;
	let hired = allies.filter(isHired).map(({ action, life, mate: { who }, x, y }): Fellow => {
		let help = helping?.who === who ? helping.share : 0;
		let left = Math.max(0, KNEE.lasts - action.time);
		return {
			who,
			x,
			y,
			life,
			kneel: action.kind === "kneel" ? { left, lasts: KNEE.lasts, help } : null,
		};
	});
	return escort === null ? hired : [...hired, escort];
}

/** Whoever the button would help up now, the nearest of those within reach, or null. */
export function helpableOf(game: Game & WithFellows): Fellow | null {
	let { hero, place } = game;
	if (place !== "floor" || hero.action.kind !== "free") return null;
	let near = fellowsOf(game)
		.filter(({ kneel }) => kneel !== null)
		.map((fellow) => ({ fellow, far: Math.hypot(fellow.x - hero.x, fellow.y - hero.y) }))
		.filter(({ far }) => far <= KNEE.near);
	return near.sort((one, other) => one.far - other.far)[0]?.fellow ?? null;
}

/** Whoever speaks now and what decides their words, or null in silence. */
export function speakerOf({ voices }: Pick<Game, "voices">): Spoken | null {
	return voices.now;
}

/** Where somebody is in the room, where they last spoke when they have just gone, or null. */
export function spotOf(game: Game, who: PersonId): Vector | null {
	let there = fellowsOf(game).find((one) => one.who === who);
	let words: { who: PersonId; at?: Vector } | null = game.voices.now;
	let said = words?.who === who ? words.at : undefined;
	return there ?? game.people.find(({ id }) => id === who) ?? said ?? null;
}
