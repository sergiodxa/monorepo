/**
 * The contract of the companions during a trip: their part of the crystals, what makes the trip count for
 * their trust, and how it ends for each of them, on their feet or carried home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Progress, Vector } from "../types";

import type { CompanionId } from "./cast";

import { BOARD, PAY, TRUST } from "./balance";
import { trustOf, tripsWith } from "./state";

/** The share of the crystals the companions still with the character keep between them, from 0 to 1. Guests keep none. */
export function shareTaken({ company }: Pick<Progress, "company">): number {
	return company.hired.filter(({ guestOf }) => guestOf === undefined).length * PAY.share;
}

/**
 * What the character keeps of a crystal of some value. The companions' part adds up to the smallest
 * fraction, so many small crystals give them as much as a large one.
 */
export function keepShare(progress: Progress, value: number): number {
	let { company } = progress;
	let part = value * shareTaken(progress) + company.owed;
	if (part === 0) return value;
	let taken = Math.floor(part + 1e-9);
	progress.company = { ...company, owed: Math.max(0, part - taken) };
	return value - taken;
}

/** Remembers that a boss fell or a mission was won, which makes this trip count however short it is. */
export function noteFeat({ floor, progress }: Game): void {
	let { company } = progress;
	if (floor > 0 && company.hired.length > 0) progress.company = { ...company, hasDeed: true };
}

/** Counts one more trip finished with somebody, or a time the character helped them below, and tells it when their trust grows. */
export function growTrust(game: Game, who: CompanionId): void {
	let { progress } = game;
	let before = trustOf(progress, who);
	let others = progress.company.trips.filter((one) => one.who !== who);
	let trips = [...others, { who, count: tripsWith(progress, who) + 1 }];
	progress.company = { ...progress.company, trips };
	let trust = trustOf(progress, who);
	if (trust > before) game.emit("trust-grew", game.hero, { who, trust });
}

/**
 * Ends the contract of everyone still there as the character leaves the dungeon. A trip they finish
 * together counts for their trust; a fall, or one too short with nothing done in it, does not.
 */
export function endContracts(
	game: Game,
	{ floors, hasFallen }: { floors: number; hasFallen: boolean },
): void {
	let { progress } = game;
	let { hasDeed, hired } = progress.company;
	let isWorthy = !hasFallen && (hasDeed || floors >= TRUST.floors);
	for (let { who } of hired) {
		if (isWorthy) growTrust(game, who);
		game.emit("companion-left", game.hero, { who, parting: hasFallen ? "fell" : "done" });
	}
	voidContracts(progress);
}

/** Forgets every contract with nothing told, as for a saved trip that cannot go on. */
export function voidContracts(progress: Progress): void {
	progress.company = { ...progress.company, hired: [], owed: 0, hasDeed: false };
}

/** Has somebody rest at the Guild for some days, out of any contract they had. */
export function sendToRest(progress: Progress, who: CompanionId): void {
	let { company, day } = progress;
	let resting = company.resting.filter((one) => one.who !== who && day < one.until);
	progress.company = {
		...company,
		hired: company.hired.filter((one) => one.who !== who),
		resting: [...resting, { who, from: day, until: day + BOARD.rests }],
	};
}

/** Takes somebody who cannot go on back to the Guild, where they rest for some days. */
export function carryHome(game: Game, who: CompanionId, at: Vector): void {
	sendToRest(game.progress, who);
	game.emit("companion-left", at, { who, parting: "hurt" });
}
