/**
 * Meeting the fox: it lets anybody close who comes up at a walk, and darts off from whoever is loud. After a few scares
 * it leaves for another floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";

import type { Meeting } from "./meeting";
import type { WaitingMount } from "./state";

import { FOX } from "./balance";
import { between, dashOn, isLoud, wayOut } from "./steps";

/** Advances the fox, answering whether it had enough and leaves. It gives whoever comes in a moment before it listens. */
export function stepFox(game: Game, fox: WaitingMount, meeting: Meeting, seconds: number): boolean {
	let { hero, room } = game;
	if (meeting.mood === "dashing") {
		let isStopped = dashOn(room, fox, meeting.heading, FOX.speed * seconds);
		if (isStopped || meeting.time >= FOX.dash) Object.assign(meeting, { mood: "open", time: 0 });
		return false;
	}
	meeting.mood = "open";
	if (meeting.time < FOX.calm || !isLoud(game) || between(fox, hero) > FOX.hears) return false;
	if (meeting.dashes >= FOX.scares) return true;
	let heading = wayOut(game, fox, FOX);
	let isCornered = heading.x === 0 && heading.y === 0;
	Object.assign(meeting, { dashes: meeting.dashes + 1, heading, time: 0 });
	meeting.isFacingLeft = heading.x < 0;
	if (!isCornered) meeting.mood = "dashing";
	game.emit("mount-startled", fox);
	return false;
}
