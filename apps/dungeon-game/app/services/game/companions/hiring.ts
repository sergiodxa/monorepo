/**
 * Hiring at the notice board of the Guild, in the town or in a city below: what everyone who offers their company today is like and costs,
 * and what taking or dismissing one does. A menu needs nothing else to show and to run the board.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { GodId, Progress } from "../types";

import { expeditions } from "../economy/expedition";
import { FLOORS_PER_LEVEL } from "../growth/balance";
import { WORSHIPS } from "../guildmates/cast";
import { guildmatesHere } from "../guildmates/gathering";
import { letterFor, MAX_SCORE } from "../progress";
import { DEPTHS } from "../world/balance";
import { godOfGuardian } from "../world/story";

import type { CompanionId, CompanionStyle } from "./cast";
import type { TrustStep } from "./state";

import { PAY } from "./balance";
import { namesBelow, namesToday, placesOpen } from "./board";
import { joinCompanion } from "./company";
import { styleFor } from "./forerunner";
import { isGuest, trustOf } from "./state";
import { floorOfCompanions } from "./strength";

/** Why somebody cannot be hired right now: no place left for them, or not enough coins on the character. */
export type HireRefusal = "full" | "coins";

/** Somebody on the board, with all a menu tells about them. */
export interface Offer extends CompanionStyle {
	who: CompanionId;
	god: GodId;
	/** How strong they are: the floor they are up to, and that as a level and a letter of the character's. */
	floor: number;
	level: number;
	letter: string;
	trust: TrustStep;
	/** The coins of the advance; for somebody hired, what dismissing them gives back. */
	price: number;
	isHired: boolean;
	/** Whether they are there because they asked for help, without charging. */
	isGuest: boolean;
	/** What keeps them from being hired, or null when they can be; always null for somebody hired. */
	refusal: HireRefusal | null;
}

/** The floor of the board: that of the city the character is in, or 0 for the one of the town. */
function floorOfBoard({ floor, place }: Pick<Game, "floor" | "place">): number {
	return place === "floor" ? floor : 0;
}

/**
 * The advance somebody asks for, in coins, which their trust makes smaller and a board deep in the dungeon
 * larger, the more the further down.
 */
export function priceOf(
	progress: Pick<Progress, "company" | "deepest">,
	who: CompanionId,
	floor = 0,
): number {
	let isWorth = 1 + PAY.below * (floor / DEPTHS.stratum);
	let share = PAY.advance[trustOf(progress, who)] * isWorth;
	return Math.max(1, expeditions(share, floorOfCompanions(progress)));
}

/** What keeps somebody from being hired, or null. */
function refusalFor(progress: Progress, who: CompanionId, price: number): HireRefusal | null {
	if (progress.company.hired.length >= placesOpen(progress)) return "full";
	return progress.coins < price ? "coins" : null;
}

/** Tells everything about somebody on the board. */
function offerOf(progress: Progress, who: CompanionId, board: number): Offer {
	let price = priceOf(progress, who, board);
	let floor = floorOfCompanions(progress);
	let contract = progress.company.hired.find((one) => one.who === who);
	let share = ((floor - 1) % FLOORS_PER_LEVEL) / FLOORS_PER_LEVEL;
	return {
		...styleFor(who, progress.god),
		who,
		god: who === "noa" ? godOfGuardian(progress.god) : WORSHIPS[who],
		floor,
		level: Math.ceil(floor / FLOORS_PER_LEVEL),
		letter: letterFor(share * (MAX_SCORE + 1)),
		trust: trustOf(progress, who),
		price: contract?.paid ?? price,
		isHired: contract !== undefined,
		isGuest: isGuest(progress, who),
		refusal: contract === undefined ? refusalFor(progress, who, price) : null,
	};
}

/**
 * Everyone on the board today: whoever is hired first, and then the ones who offer their company. The board of
 * a city has only the last ones, since whoever is hired is already on the way.
 */
export function offersToday(game: Pick<Game, "floor" | "place" | "progress" | "seed">): Offer[] {
	let { progress, seed } = game;
	let board = floorOfBoard(game);
	if (board > 0)
		return namesBelow(seed, progress, board).map((who) => offerOf(progress, who, board));
	let hired = progress.company.hired.map(({ who }) => who);
	let others = namesToday(seed, progress).filter((who) => !hired.includes(who));
	return [...hired, ...others].map((who) => offerOf(progress, who, 0));
}

/**
 * Hires somebody from the board for the coins of their advance: for the next trip in the town, and from that
 * moment on in a city. Answers what keeps the
 * character from it, changing nothing, or null once they are hired; `away` is for whoever is not on the board.
 */
export function hire(game: Game, who: CompanionId): HireRefusal | "away" | null {
	let { progress } = game;
	let offer = offersToday(game).find((one) => one.who === who);
	let isBelow = floorOfBoard(game) > 0;
	if (offer === undefined || offer.isHired) return "away";
	if (!isBelow && game.building !== "guild") return "away";
	if (offer.refusal !== null) return offer.refusal;
	let { price } = offer;
	progress.coins -= price;
	let contract = { who, paid: price, day: progress.day };
	progress.company = { ...progress.company, hired: [...progress.company.hired, contract] };
	game.people = game.people.filter(({ id }) => id !== who);
	game.emit("hired", game.hero, { who });
	if (isBelow) {
		game.people = game.people.filter(({ id }) => id !== who);
		joinCompanion(game, who);
	}
	return null;
}

/**
 * Lets somebody hired go before the trip, with the advance back and them in the Guild again. Answers
 * false, changing nothing, for whoever is not hired and anywhere but at the Guild of the town.
 */
export function dismiss(game: Game, who: CompanionId): boolean {
	let { progress } = game;
	let { company } = progress;
	let contract = company.hired.find((one) => one.who === who);
	if (contract === undefined || game.building !== "guild") return false;
	progress.coins += contract.paid;
	progress.company = { ...company, hired: company.hired.filter((one) => one !== contract) };
	let back = guildmatesHere(game).filter(({ id }) => id === who);
	game.people = [...game.people, ...back];
	game.emit("dismissed", game.hero, { who });
	return true;
}
