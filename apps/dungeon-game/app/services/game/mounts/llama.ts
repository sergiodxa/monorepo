/**
 * Meeting the llama: it looks away from whoever comes up to it, and walks after whoever leaves it slowly. Once it has
 * followed them for a while it trusts them, and comes beside them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";

import { wayTo } from "../movement";

import type { Meeting } from "./meeting";
import type { WaitingMount } from "./state";

import { LLAMA } from "./balance";
import { between, isGood, isLoud } from "./steps";

/** Walks after the character for a step, as far as its own ground goes, and answers whether it moved. */
function follow({ hero, room }: Game, llama: WaitingMount, seconds: number): boolean {
	if (between(llama, hero) <= LLAMA.beside) return false;
	let way = wayTo(room, llama, hero);
	let next = {
		x: llama.x + way.x * LLAMA.speed * seconds,
		y: llama.y + way.y * LLAMA.speed * seconds,
	};
	if (!isGood(room, llama, next)) return false;
	Object.assign(llama, next);
	return true;
}

/**
 * Advances the llama: proud, on its way after the character, or beside them. A run or a blow puts it off. Where
 * something it does not cross stops it, it trusts them all the same and waits there.
 */
export function stepLlama(
	game: Game,
	llama: WaitingMount,
	meeting: Meeting,
	seconds: number,
): void {
	if (meeting.mood === "open") return;
	let { hero } = game;
	let far = between(llama, hero);
	if (meeting.mood === "waiting") {
		if (far < LLAMA.near && !meeting.hasNoticed) {
			meeting.hasNoticed = true;
			game.emit("mount-startled", llama);
		}
		if (!meeting.hasNoticed || far < LLAMA.leaves) return;
		if (isLoud(game) || far > LLAMA.lost) meeting.hasNoticed = false;
		else Object.assign(meeting, { mood: "coming", time: 0 });
		return;
	}
	if (isLoud(game)) {
		Object.assign(meeting, { mood: "waiting", hasNoticed: false, time: 0 });
		return;
	}
	let isBeside = far <= LLAMA.beside;
	let isWalking = follow(game, llama, seconds);
	meeting.isFacingLeft = hero.x < llama.x;
	if (!isBeside) meeting.trust += seconds;
	if (meeting.trust < LLAMA.trust || isWalking) return;
	Object.assign(meeting, { mood: "open", time: 0 });
	game.emit("mount-opened", llama);
}
