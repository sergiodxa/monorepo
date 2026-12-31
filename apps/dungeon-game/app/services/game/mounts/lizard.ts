/**
 * Meeting the lizard: it hides in a crack from whoever moves near it, and comes out to whoever stands still. It
 * walks up to them by itself, so patience is all it asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Vector } from "../types";

import { wayTo } from "../movement";

import type { Meeting } from "./meeting";
import type { WaitingMount } from "./state";

import { LIZARD } from "./balance";
import { between, isGood, stepTo } from "./steps";

/** Goes back to its crack, or stays in it. */
function hide(game: Game, lizard: WaitingMount, meeting: Meeting): void {
	let isHome = between(lizard, meeting.home) < 1;
	Object.assign(meeting, {
		mood: isHome ? "hidden" : "dashing",
		time: 0,
		isFacingLeft: meeting.home.x < lizard.x,
	});
	game.emit("mount-startled", lizard);
}

/** Runs home. Whatever is in its way, it is in its crack soon after. */
function dash({ room }: Game, lizard: WaitingMount, meeting: Meeting, seconds: number): void {
	let { home } = meeting;
	let way = wayTo(room, lizard, home);
	let isHome = stepTo(room, lizard, home, way, LIZARD.dash * seconds);
	if (!isHome && meeting.time < LIZARD.late) return;
	Object.assign(lizard, { x: home.x, y: home.y });
	Object.assign(meeting, { mood: "hidden", time: 0 });
}

/** Where it stands for somebody: to the side it comes from, so neither covers the other, or as near as it can. */
function spotBeside({ hero, room }: Game, lizard: WaitingMount): Vector {
	let side = lizard.x < hero.x ? -1 : 1;
	let spot = { x: hero.x + side * LIZARD.beside, y: hero.y };
	return isGood(room, lizard, spot) ? spot : hero;
}

/** Walks up to somebody still, and lets them calm it once it is there. */
function come(game: Game, lizard: WaitingMount, meeting: Meeting, seconds: number): void {
	let { hero, room } = game;
	let spot = spotBeside(game, lizard);
	let isClose = spot === hero && between(lizard, hero) <= LIZARD.close;
	let way = wayTo(room, lizard, spot);
	if (!isClose && !stepTo(room, lizard, spot, way, LIZARD.walk * seconds)) return;
	Object.assign(meeting, { mood: "open", time: 0 });
	game.emit("mount-opened", lizard);
}

/** Advances the lizard: in its crack, on its way to somebody still, or beside them. */
export function stepLizard(
	game: Game,
	lizard: WaitingMount,
	meeting: Meeting,
	seconds: number,
): void {
	let { hero, running } = game;
	let far = between(lizard, hero);
	let isBusy = hero.action.kind !== "free";
	let isStill = !hero.moving && !isBusy;
	switch (meeting.mood) {
		case "dashing":
			dash(game, lizard, meeting, seconds);
			return;
		case "open":
			if (running || isBusy || far > LIZARD.leaves) hide(game, lizard, meeting);
			return;
		case "coming":
			if (!isStill || meeting.time > LIZARD.lost) hide(game, lizard, meeting);
			else come(game, lizard, meeting, seconds);
			return;
		default:
			if (!isStill && far < LIZARD.shy && meeting.mood === "waiting") hide(game, lizard, meeting);
			if (!isStill || far > LIZARD.sees) meeting.time = 0;
			if (meeting.time >= LIZARD.wait) Object.assign(meeting, { mood: "coming", time: 0 });
	}
}
