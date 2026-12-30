/**
 * The trip of a neighbor who asked to be taken to a floor: they wait beside the entrance, go down with the
 * character, pay as soon as they are there and safe, and go home without paying when it ends any other way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Person, Progress } from "../types";

import { isEscortReady, joinEscort, partWithEscort } from "../companions/escorts";
import { isAwake } from "../foes";
import { standingOn } from "../movement";
import { noteHelped } from "../neighborhood/feast";
import { planPlace } from "../neighborhood/places";
import { moveReputation } from "../reputation";
import { POSTS } from "../town";

import type { RequestGoal, TakenRequest } from "./state";

import { ESCORTS, REQUESTS } from "./balance";
import { TRAVELERS } from "./tales";

/** The tile they wait on, beside the way down and clear of it. */
export const WAITING_AT = { column: 35, row: 13 } as const;

/** A request to be taken to a floor. */
export type Escort = TakenRequest & { goal: Extract<RequestGoal, { kind: "escort" }> };

/** How a trip with somebody ends before their floor. */
export type EscortEnd =
	/** They were hurt twice, and the Guild carried them home. */
	| "hurt"
	/** The character went back to the town. */
	| "returned"
	/** The character fell. */
	| "fell";

/** Whether a request is about taking somebody to a floor. */
function isEscort(request: TakenRequest): request is Escort {
	return request.goal.kind === "escort";
}

/** Whoever the character said they would take, or null. There is one at most. */
export function escortOf({ requests }: Pick<Progress, "requests">): Escort | null {
	return requests.taken.find(isEscort) ?? null;
}

/** Whoever is below with the character on the way to their floor, or null. */
export function escortBelow(progress: Pick<Progress, "requests">): Escort | null {
	let escort = escortOf(progress);
	return escort?.isBelow === true ? escort : null;
}

/** Whether somebody's place today is beside the entrance. */
function isAtEntrance({ post }: Person): boolean {
	let { x, y } = standingOn(WAITING_AT.column, WAITING_AT.row);
	return post.x === x && post.y === y;
}

/**
 * Has whoever waits to be taken down stand beside the entrance, and whoever waited there before go back to their own corner.
 * They walk there while the character looks, and are already there when the character comes out to the streets.
 */
export function placeTraveler(
	people: ReadonlyArray<Person>,
	progress: Progress,
	{ isAtOnce = false }: { isAtOnce?: boolean } = {},
): void {
	let waiting = escortOf(progress)?.goal.who;
	for (let person of people) {
		let who = TRAVELERS.find((id) => id === person.id);
		if (who === undefined) continue;
		let isWaiting = who === waiting;
		let { column, row } = isWaiting ? WAITING_AT : POSTS[who];
		let post = standingOn(column, row);
		let isPosted = person.post.x === post.x && person.post.y === post.y;
		if (!isWaiting && !isAtEntrance(person)) continue;
		if (isPosted && !(isAtOnce && isWaiting)) continue;
		person.post = post;
		person.goal = isAtOnce ? null : post;
		if (isAtOnce) Object.assign(person, post);
	}
}

/** Takes whoever waits at the entrance along, as a trip begins. */
export function setOutWithEscort(game: Game): void {
	let escort = escortOf(game.progress);
	if (escort === null) return;
	escort.isBelow = true;
	joinEscort(game, escort.goal.who);
}

/** Has them wait at the entrance again, for a trip that was never saved or cannot go on. */
export function waitAgain(progress: Progress): void {
	let escort = escortOf(progress);
	if (escort !== null) escort.isBelow = false;
}

/** Closes the request of whoever is being taken down. */
function close({ requests }: Progress, escort: Escort): void {
	requests.taken = requests.taken.filter((one) => one !== escort);
}

/**
 * Has whoever is below say why they wanted to come and pay for it, once they are on their floor or deeper and
 * beside the character in a room where no foe is awake. Answers whether they did; then they go home on their own.
 */
export function arriveWithEscort(game: Game): boolean {
	let { encounter, floor, place, progress, room } = game;
	let escort = escortBelow(progress);
	if (escort === null || place !== "floor" || floor < escort.floor) return false;
	if (encounter !== null || room.foes.some(isAwake) || !isEscortReady(game)) return false;
	close(progress, escort);
	partWithEscort(game);
	planPlace(game, escort);
	progress.coins += escort.pay;
	moveReputation(progress, REQUESTS.reputation);
	noteHelped(progress, escort.from);
	game.encounter = { kind: "met", request: escort };
	game.emit("request-paid", game.hero, { request: escort });
	return true;
}

/** Sends whoever is below home without paying. The town only minds when they were hurt. */
export function loseEscort(game: Game, end: EscortEnd): void {
	let { hero, progress } = game;
	let escort = escortBelow(progress);
	if (escort === null) return;
	close(progress, escort);
	if (end === "hurt") moveReputation(progress, ESCORTS.hurt);
	game.emit("request-failed", hero, { request: escort, end });
}
