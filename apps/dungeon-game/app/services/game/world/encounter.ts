/**
 * What the character stops for in the dungeon: something to read, a conversation, a trip, an offering
 * or a grave. The game waits while there is one, the page shows it, and each answer gives what follows
 * and how the playthrough changes. Prices are settled when it opens, so the page only shows them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Account } from "../economy/state";
import type { GuildmateId } from "../guildmates/cast";
import type { Trace } from "../guildmates/others/state";
import type { CandidateId } from "../guildmates/stories";
import type { DishId, NoDish } from "../neighborhood/places";
import type { KeepsakeId } from "../neighborhood/state";
import type { Request } from "../requests/state";
import type { GuestNews } from "../requests/talking";
import type { Equipment, GodId } from "../types";

import { expeditions } from "../economy/expedition";
import { fundsOf, spend } from "../economy/state";
import { payTransport, payTripHome, transportPrice, tripHomePrice } from "../economy/travel";

import type { SceneId } from "./story";
import type { FragmentId, TruthId, WorldFixture, WorldProgress } from "./types";

import { OFFERING } from "./balance";
import { openGrave } from "./cemetery";
import { destinationsFrom, receiveBlessing } from "./memory";
import { beatGuardian, hear, learn, meetGuardian, sceneAtDoor, visitGuardian } from "./story";

/** A trip somebody sells. */
export interface Trip {
	/** The city it goes down to, or 0 for home. */
	to: number;
	price: number;
	/** Whether the character has the coins, with their savings. */
	isAffordable: boolean;
}

/** Something the game waits for the player to answer. */
export type Encounter =
	| { kind: "fragment"; fragment: FragmentId }
	/** What the Guild tells once it trusts the character. */
	| { kind: "truth"; truth: TruthId }
	/** What the one who went before says when visited in the city. */
	| { kind: "visit"; line: string }
	/** The door of the Abyss, shut. */
	| { kind: "door" }
	| { kind: "grave"; day: number; item: Equipment | null }
	| { kind: "scene"; scene: SceneId }
	| { kind: "trips"; trips: Trip[] }
	| { kind: "offering"; god: GodId; price: number; isAffordable: boolean }
	/** Somebody of the Guild who is hurt, and whether the belt has a potion for them. */
	| { kind: "lost"; who: CandidateId; hasPotion: boolean }
	/** What they say on their feet again. */
	| { kind: "thanks"; who: CandidateId }
	/** What another adventurer left on a floor, and whether the character can tell whose it is. */
	| { kind: "trace"; who: GuildmateId; trace: Trace; isKnown: boolean }
	/** Another adventurer hurt below, who asks to be taken home, what the Guild would pay from there, and whether nobody else is being walked already. */
	| { kind: "hurt"; who: GuildmateId; pay: number; canCome: boolean }
	/** The same one safe in the town, and the coins the Guild has just paid. */
	| { kind: "home"; who: GuildmateId; pay: number }
	/** What is left of them, for whoever came late. */
	| { kind: "remains"; who: CandidateId }
	/**
	 * What somebody asks for: whether the character already said yes, whether they can take no more, and
	 * whether whoever asks goes along.
	 */
	| {
			kind: "request";
			request: Request;
			isTaken: boolean;
			isFull: boolean;
			guest: GuestNews | null;
	  }
	/** What a neighbor collects, for the character to say whether they look for it. */
	| { kind: "keepsake"; set: KeepsakeId }
	/** The dish of the day at the kitchen, what it costs, and why there is none for the character, if anything. */
	| { kind: "kitchen"; dish: DishId; price: number; refusal: NoDish | null }
	/** What somebody met below because of a request says, or whoever was taken to their floor. */
	| { kind: "met"; request: Request };

/** What the player answers: that it is enough, that they accept, that they pray, that somebody comes along again, or where to go. */
export type EncounterAnswer = "close" | "accept" | "pray" | "together" | { to: number };

/** The playthrough an encounter reads and changes. */
export interface Party<A extends Account> {
	account: A;
	/** The god the character worships. */
	god?: GodId | null;
	world: WorldProgress;
	/** The floor the character is on, or 0 outside the dungeon. */
	floor: number;
}

/** What the engine does after an answer, besides keeping the playthrough. */
export type Consequence =
	/** The one who went before raises their guard. */
	| { kind: "fight" }
	/** The character arrives at a city, or home with 0. */
	| { kind: "travel"; to: number }
	| { kind: "blessed"; god: GodId }
	/** The character prays at the statue instead of leaving anything. */
	| { kind: "prays" }
	/** The item left in a grave. The world keeps the grave empty, so it goes somewhere even without room. */
	| { kind: "inherited"; item: Equipment }
	/** A price nobody can pay any more. */
	| { kind: "refused" };

/** What follows an answer. */
export interface Answered<A extends Account> {
	/** What the game waits for next, or null to go on. */
	encounter: Encounter | null;
	account: A;
	world: WorldProgress;
	consequence: Consequence | null;
}

/** The trips sold on a floor, home first; from the entrance of the dungeon, at 0, only the ones down. */
export function tripsFrom({ account, floor, world }: Party<Account>): Encounter {
	let funds = fundsOf(account);
	let price = (to: number) =>
		to === 0 ? tripHomePrice(account, floor) : transportPrice(account, to);
	let places = [...(floor > 0 ? [0] : []), ...destinationsFrom(world, floor)];
	return {
		kind: "trips",
		trips: places.map((to) => ({ to, price: price(to), isAffordable: price(to) <= funds })),
	};
}

/** The conversation with the one who guards the door, or null once they are home. */
export function meetAtDoor(world: WorldProgress): Encounter | null {
	let scene = sceneAtDoor(world);
	return scene === null ? null : { kind: "scene", scene };
}

/** What using something of the dungeon opens, or null for what the game does without asking. */
export function encounterWith(fixture: WorldFixture, party: Party<Account>): Encounter | null {
	let { account, floor, god = null, world } = party;
	switch (fixture.kind) {
		case "carving":
		case "note":
		case "teller":
		case "barricade":
			return fixture.fragment === undefined
				? null
				: { kind: "fragment", fragment: fixture.fragment };
		case "abyss-door":
			return { kind: "door" };
		case "grave":
			return world.grave === null
				? null
				: { kind: "grave", day: world.grave.day, item: world.grave.item };
		case "carrier":
			return tripsFrom(party);
		case "shrine": {
			if (god === null) return null;
			let price = expeditions(OFFERING, floor);
			return { kind: "offering", god, price, isAffordable: price <= fundsOf(account) };
		}
		default:
			return null;
	}
}

/**
 * Beats the one who went before, at the moment they yield: the door opens and is kept open whatever the
 * player does with the words that follow. `isFirst` gives their weapon, once.
 */
export function yieldAtDoor(
	world: WorldProgress,
	day: number,
): { encounter: Encounter; isFirst: boolean; world: WorldProgress } {
	return { ...beatGuardian(world, day), encounter: { kind: "scene", scene: "yielding" } };
}

/** Visits the one who went before in the city. */
export function visitAtHome(world: WorldProgress): { encounter: Encounter; world: WorldProgress } {
	let visit = visitGuardian(world);
	return { encounter: { kind: "visit", line: visit.line }, world: visit.world };
}

/** Answers an encounter. Whatever is read or heard is remembered, however the player leaves it. */
export function answerEncounter<A extends Account>(
	encounter: Encounter,
	answer: EncounterAnswer,
	{ account, floor, world }: Party<A>,
): Answered<A> {
	let after: Answered<A> = { encounter: null, account, world, consequence: null };
	switch (encounter.kind) {
		case "fragment":
			return { ...after, world: hear(world, encounter.fragment) };
		case "truth":
			return { ...after, world: learn(world, encounter.truth) };
		case "grave": {
			let opened = openGrave(world);
			if (opened.item === null) return after;
			return {
				...after,
				world: opened.world,
				consequence: { kind: "inherited", item: opened.item },
			};
		}
		case "scene":
			if (encounter.scene === "yielding") {
				return { ...after, encounter: { kind: "scene", scene: "opening" } };
			}
			if (encounter.scene === "opening") return after;
			return {
				...after,
				world: meetGuardian(world),
				consequence: answer === "accept" ? { kind: "fight" } : null,
			};
		case "trips": {
			if (typeof answer === "string") return after;
			let { to } = answer;
			let paid =
				to === 0
					? payTripHome(account, floor)
					: payTransport(account, to, destinationsFrom(world, floor));
			if (isFailure(paid)) return { ...after, encounter, consequence: { kind: "refused" } };
			return { ...after, account: paid.data.account, consequence: { kind: "travel", to } };
		}
		case "offering": {
			if (answer === "pray") return { ...after, consequence: { kind: "prays" } };
			if (answer !== "accept") return after;
			let paid = spend(account, encounter.price);
			if (paid === null) return { ...after, encounter, consequence: { kind: "refused" } };
			let { god } = encounter;
			return {
				...after,
				account: paid,
				world: receiveBlessing(world, god),
				consequence: { kind: "blessed", god },
			};
		}
		default:
			return after;
	}
}
