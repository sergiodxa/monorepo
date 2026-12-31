/**
 * Meeting the porcupine: its quills go up when somebody comes near, and down for a moment every little while. Whoever
 * waits beside it finds that moment.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";

import type { Meeting } from "./meeting";
import type { WaitingMount } from "./state";

import { PORCUPINE } from "./balance";
import { between, isLoud, pushAway } from "./steps";

/** Raises its quills, from the beginning. */
function bristle(game: Game, porcupine: WaitingMount, meeting: Meeting): void {
	Object.assign(meeting, { mood: "bristling", time: 0 });
	game.emit("mount-bristled", porcupine);
}

/** Advances the porcupine: at ease, with its quills up, or with them down for a moment. */
export function stepPorcupine(game: Game, porcupine: WaitingMount, meeting: Meeting): void {
	let far = between(porcupine, game.hero);
	if (meeting.mood === "waiting") {
		if (far < PORCUPINE.near) bristle(game, porcupine, meeting);
		return;
	}
	if (far > PORCUPINE.away) {
		Object.assign(meeting, { mood: "waiting", time: 0 });
		return;
	}
	if (meeting.mood === "open") {
		if (meeting.time >= PORCUPINE.down || isLoud(game)) bristle(game, porcupine, meeting);
		return;
	}
	if (far < PORCUPINE.touch) {
		pushAway(game, porcupine, PORCUPINE.far);
		game.emit("mount-bumped", game.hero);
		meeting.time = 0;
	}
	if (isLoud(game)) meeting.time = 0;
	if (meeting.time < PORCUPINE.up) return;
	Object.assign(meeting, { mood: "open", time: 0 });
	game.emit("mount-opened", porcupine);
}
