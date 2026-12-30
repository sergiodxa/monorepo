/**
 * How a request is asked for, taken, done and paid: by talking with whoever has it, with an answer that
 * costs nothing, whatever it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Person, PersonId, Progress, Speech } from "../types";
import type { EncounterAnswer } from "../world/encounter";
import type { WorldFixture } from "../world/types";

import { askFor } from "../bestiary/state";
import { bringGuest, guestRefusal, sendGuestBack } from "../companions/guests";
import { isGuildmate } from "../guildmates/cast";
import { takeItem } from "../inventory";
import { noteHelped } from "../neighborhood/feast";
import { planPlace } from "../neighborhood/places";
import { moveReputation } from "../reputation";

import type { Request, RequestGoal, TakenRequest } from "./state";
import type { Tale } from "./tales";

import { REQUESTS } from "./balance";
import { placeTraveler } from "./escorts";
import { followWanted, requestOfFoe, spotOf } from "./placing";
import { TALES } from "./tales";

/** Who already spoke of their request, and says something else the next time. */
const TOLD = new WeakMap<Game, Set<PersonId>>();

/** What somebody's request is waiting for: the character's answer, or that they are told it is done. */
export type Sign = "asks" | "due";

/** How many of the parts asked for the character has, in the bag and at home. */
export function partsOf(
	{ bag, chest }: Pick<Progress, "bag" | "chest">,
	{ part }: Extract<RequestGoal, { kind: "bring" }>,
): number {
	return [...bag.items, ...chest.items].reduce(
		(sum, item) => sum + (item.type === "part" && item.part === part ? item.count : 0),
		0,
	);
}

/** Whether all that is left of a request is to tell whoever asked. */
export function isDue(progress: Progress, { goal, isDone }: TakenRequest): boolean {
	return goal.kind === "bring" ? partsOf(progress, goal) >= goal.count : isDone;
}

/** What shows over a person, or null. Nobody asks a character the Guild does not know yet. */
export function signOver(progress: Progress, person: PersonId): Sign | null {
	if (!progress.registered) return null;
	let { asked, taken } = progress.requests;
	let own = taken.find(({ from }) => from === person);
	if (own !== undefined) return isDue(progress, own) ? "due" : null;
	return asked.some(({ from }) => from === person) ? "asks" : null;
}

/**
 * What there is to tell of somebody who wants to be there for their own request: that they come once the
 * character says so, that they already do, or that there is no place left for them.
 */
export type GuestNews = "comes" | "coming" | "full";

/** Whether whoever asks goes along on the next trip, or null when the character goes without them. */
export function guestFor(
	{ place, progress }: Pick<Game, "place" | "progress">,
	{ from, goal, id, tale }: Request,
): GuestNews | null {
	let told: Tale | undefined = TALES[from][tale - 1];
	if (goal.kind !== "foe" || told?.kind !== "foe" || told.comes !== true) return null;
	if (!isGuildmate(from) || place === "floor") return null;
	let { company, requests } = progress;
	if (company.hired.some(({ guestOf }) => guestOf === id)) return "coming";
	if (requests.taken.some((one) => one.id === id && one.isDone)) return null;
	let refusal = guestRefusal(progress, from);
	if (refusal === "away") return null;
	return refusal ?? "comes";
}

/** Has whoever asks come along when they want to and there is a place for them. */
function invite(game: Game, request: Request): void {
	let { from, id } = request;
	if (guestFor(game, request) !== "comes" || !isGuildmate(from)) return;
	if (bringGuest(game, from, id) === null) game.emit("guest-coming", game.hero, { who: from });
}

/** Has somebody say their words about a request. */
function say(game: Game, person: Person, about: NonNullable<Speech["request"]>): void {
	person.talking = true;
	game.speech = { person: person.id, line: 0, request: about };
}

/** Hands over the parts asked for, from the bag first. */
function handOver(
	progress: Progress,
	{ count, part }: Extract<RequestGoal, { kind: "bring" }>,
): void {
	let left = count;
	for (let store of ["bag", "chest"] as const) {
		if (left <= 0) return;
		let given = takeItem(progress, store, `part-${part}`, left);
		left -= given?.type === "part" ? given.count : 0;
	}
}

/** Pays for a request that is done, and closes it. */
function pay(game: Game, person: Person, request: TakenRequest): void {
	let { progress } = game;
	if (request.goal.kind === "bring") handOver(progress, request.goal);
	progress.requests.taken = progress.requests.taken.filter((one) => one !== request);
	progress.coins += request.pay;
	moveReputation(progress, REQUESTS.reputation);
	noteHelped(progress, request.from);
	planPlace(game, request);
	say(game, person, { ...request, says: "thanks" });
	game.emit("request-paid", person, { request });
}

/**
 * Has a person speak of their request, answering whether they did: they pay for one that is done, and stop
 * the character with one that is not. After that they say something of their own before they bring it up again.
 */
export function speakOfRequest(game: Game, person: Person): boolean {
	let { building, progress } = game;
	if (building === "church" || !progress.registered) return false;
	let { asked, taken } = progress.requests;
	let own = taken.find(({ from }) => from === person.id);
	if (own !== undefined && isDue(progress, own)) {
		pay(game, person, own);
		return true;
	}
	let request: Request | undefined = own ?? asked.find(({ from }) => from === person.id);
	if (request === undefined) return false;
	let told = TOLD.get(game) ?? new Set();
	TOLD.set(game, told);
	if (told.delete(person.id)) return false;
	told.add(person.id);
	let isFull = taken.length >= REQUESTS.most;
	let guest = guestFor(game, request);
	game.encounter = { kind: "request", request, isTaken: own !== undefined, isFull, guest };
	return true;
}

/** Says yes to a request, which puts what it is about on its floor. */
function take(game: Game, request: Request): void {
	let { progress, seed } = game;
	let { asked, taken } = progress.requests;
	let spot = spotOf(seed, progress, request);
	let { kind } = request.goal;
	progress.requests.asked = asked.filter(({ id }) => id !== request.id);
	let isLost = spot === null && kind !== "foe" && kind !== "bring" && kind !== "escort";
	taken.push({ ...request, spot, isDone: isLost });
	if (request.goal.kind === "foe") askFor(progress.bestiary, request.goal.species);
	followWanted(game);
	placeTraveler(game.people, progress);
	invite(game, request);
}

/** Answers a request, or changes the answer given before. A no costs nothing, and neither does going back on a yes. `together` asks them along again. */
export function answerRequest(game: Game, by: EncounterAnswer): void {
	let { encounter, progress } = game;
	if (encounter?.kind !== "request") return;
	let { isFull, isTaken, request } = encounter;
	if (by === "accept" && !isTaken && isFull) return;
	game.encounter = null;
	let answer: NonNullable<Speech["request"]>["says"] = isTaken ? "waiting" : "declined";
	if (by === "together" && isTaken) {
		invite(game, request);
		answer = "accepted";
	} else if (by === "accept" && isTaken) {
		let { requests } = progress;
		requests.taken = requests.taken.filter(({ id }) => id !== request.id);
		followWanted(game);
		placeTraveler(game.people, progress);
		sendGuestBack(game, request.id);
		answer = "declined";
	} else if (by === "accept") {
		take(game, request);
		answer = "accepted";
	}
	let person = game.people.find(({ id }) => id === request.from);
	if (person !== undefined) {
		say(game, person, { ...request, says: answer });
		game.emit("talked", person);
	}
	if (by === "accept") game.emit("request-answered", game.hero, { request });
}

/** Notes that what a request asked for is done, and only has to be told. */
function finish(game: Game, request: TakenRequest): void {
	if (request.isDone) return;
	request.isDone = true;
	game.emit("request-done", game.hero, { request });
}

/** Notes the fall of a foe somebody asked about. */
export function noteWanted(game: Game, foe: Foe): void {
	let request = requestOfFoe(game.progress, foe);
	if (request === null) return;
	finish(game, request);
	game.emit("wanted-beaten", foe, { request });
}

/** Takes what a request has waiting in a room, or talks with whoever waits there. */
export function reachAwaited(game: Game, { request: id }: WorldFixture): void {
	let request = game.progress.requests.taken.find((one) => one.id === id);
	if (request === undefined) return;
	finish(game, request);
	if (request.goal.kind !== "find") game.encounter = { kind: "met", request };
}
