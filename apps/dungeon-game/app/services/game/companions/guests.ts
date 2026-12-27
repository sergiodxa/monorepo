/**
 * Guests: an adventurer who asks the character for help and comes along to see it done. They take one of the
 * two places and fight as anybody hired, without an advance or a part of the crystals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { GuildmateId } from "../guildmates/cast";
import type { Progress } from "../types";

import { guildmatesHere } from "../guildmates/gathering";

import { PLACES } from "./balance";
import { isResting } from "./board";
import { isHired } from "./state";
import { postOf } from "./waiting";

/** Why somebody cannot come along: both places are taken, or they are already coming or resting. */
export type GuestRefusal = "full" | "away";

/**
 * What keeps somebody from coming along, or null. Both places are open to guests from the start, since the
 * Guild has no say in who a friend walks with.
 */
export function guestRefusal(
	progress: Pick<Progress, "company" | "day">,
	who: GuildmateId,
): GuestRefusal | null {
	if (isHired(progress, who) || isResting(progress, who)) return "away";
	return progress.company.hired.length >= PLACES.companions ? "full" : null;
}

/**
 * Has somebody come along on the next trip for a request of theirs. Out in the streets they walk to the way
 * down; from anywhere else they are there when the character comes out. Answers what kept them, or null.
 */
export function bringGuest(game: Game, who: GuildmateId, request: string): GuestRefusal | null {
	let { people, place, progress } = game;
	let refusal = place === "floor" ? "away" : guestRefusal(progress, who);
	if (refusal !== null) return refusal;
	let { company, day } = progress;
	let post = postOf(company.hired.length);
	let contract = { who, paid: 0, day, guestOf: request };
	progress.company = { ...company, hired: [...company.hired, contract] };
	game.people =
		place === "town"
			? people.map((one) =>
					one.id === who
						? { ...one, post, goal: post, waits: true, talking: false, pause: WALKS }
						: one,
				)
			: people.filter(({ id }) => id !== who);
	game.emit("hired", game.hero, { who });
	return null;
}

/** The longest somebody walks to the way down before they wait where they are for a while, in seconds. */
const WALKS = 20;

/**
 * Has whoever came for a request go back to their day, as when the character gives it up before going down.
 * Below, and with nobody there for it, changes nothing and answers false.
 */
export function sendGuestBack(game: Game, request: string): boolean {
	let { company } = game.progress;
	let contract = company.hired.find(({ guestOf }) => guestOf === request);
	if (contract === undefined || game.place === "floor") return false;
	let { who } = contract;
	game.progress.company = { ...company, hired: company.hired.filter((one) => one !== contract) };
	for (let person of game.people) if (person.id === who) person.waits = false;
	if (game.building === "guild") {
		game.people.push(...guildmatesHere(game).filter(({ id }) => id === who));
	}
	game.emit("dismissed", game.hero, { who });
	return true;
}
