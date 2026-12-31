/**
 * Meeting the skunk: it lets its smell out at whoever comes near for the first time, and at whoever is loud beside it.
 * Once the cloud is gone, somebody calm can come close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";

import type { Meeting } from "./meeting";
import type { WaitingMount } from "./state";

import { SKUNK } from "./balance";
import { between, isLoud, pushAway } from "./steps";

/** Advances the skunk: waiting to be startled, in its cloud, or calm. */
export function stepSkunk(game: Game, skunk: WaitingMount, meeting: Meeting): void {
	let far = between(skunk, game.hero);
	if (meeting.mood === "reeking") {
		if (meeting.time < SKUNK.lasts) return;
		Object.assign(meeting, { mood: "open", time: 0 });
		game.emit("mount-opened", skunk);
		return;
	}
	let isStartled = meeting.mood === "waiting" || isLoud(game);
	if (far > SKUNK.near || !isStartled) return;
	Object.assign(meeting, { mood: "reeking", time: 0 });
	if (far < SKUNK.radius + SKUNK.far) pushAway(game, skunk, SKUNK.far);
	game.emit("mount-reeked", skunk);
}
