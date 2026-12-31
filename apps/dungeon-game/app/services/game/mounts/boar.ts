/**
 * Meeting the boar: it charges at whoever it sees, and pushes them if it reaches them. Each charge dodged tires it, and
 * after a few it lets them come close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";

import { directionTo } from "../combat";

import type { Meeting } from "./meeting";
import type { WaitingMount } from "./state";

import { BOAR } from "./balance";
import { between, dashOn, isClear, pushAway } from "./steps";

/** Runs straight at where the character was. One that passes without touching them counts for them. */
function charge(game: Game, boar: WaitingMount, meeting: Meeting, seconds: number): void {
	let { hero, room } = game;
	let isStopped = dashOn(room, boar, meeting.heading, BOAR.speed * seconds);
	let isHit = hero.action.kind !== "dodge" && between(boar, hero) < BOAR.touch;
	if (!isHit && !isStopped && meeting.time < BOAR.run) return;
	Object.assign(meeting, { mood: "waiting", time: 0 });
	if (isHit) {
		pushAway(game, boar, BOAR.far);
		game.emit("mount-bumped", hero);
		return;
	}
	meeting.rolls += 1;
	game.emit("mount-played", boar);
}

/** Advances the boar: resting, taking aim, charging, or too tired to go on. */
export function stepBoar(game: Game, boar: WaitingMount, meeting: Meeting, seconds: number): void {
	let { hero, room } = game;
	let far = between(boar, hero);
	let isSeen = isClear(room, boar, hero);
	switch (meeting.mood) {
		case "open":
			return;
		case "dashing":
			charge(game, boar, meeting, seconds);
			return;
		case "aiming":
			if (meeting.time < BOAR.aim) return;
			Object.assign(meeting, { mood: "dashing", time: 0, heading: directionTo(boar, hero) });
			meeting.isFacingLeft = hero.x < boar.x;
			game.emit("mount-startled", boar);
			return;
		default:
			if (far > BOAR.lost || !isSeen) meeting.isPlaying = false;
			if (meeting.rolls >= BOAR.dodges) {
				Object.assign(meeting, { mood: "open", isPlaying: false, time: 0 });
				game.emit("mount-opened", boar);
			} else if (meeting.time >= BOAR.rest && far <= BOAR.sees && isSeen) {
				Object.assign(meeting, { mood: "aiming", isPlaying: true, time: 0 });
				game.emit("mount-aimed", boar);
			}
	}
}
