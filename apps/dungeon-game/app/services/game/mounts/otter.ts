/**
 * Meeting the otter: it slides around the character, and wants them to roll as well. Each slide answered with a
 * roll wins it over a little, and after a few it lets them come close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Vector } from "../types";

import { directionTo } from "../combat";

import type { Meeting } from "./meeting";
import type { WaitingMount } from "./state";

import { OTTER } from "./balance";
import { between, isClear, stepTo } from "./steps";

/** How far around the character a slide goes, in degrees, from the one it likes best. */
const TURNS = [110, -110, 80, -80, 140, -140, 55, -55] as const;

/** Where the next slide ends, on a circle around the character, or null with no room for one. */
function nextSpot({ hero, room }: Game, otter: Vector): Vector | null {
	let angle = Math.atan2(otter.y - hero.y, otter.x - hero.x);
	for (let turn of TURNS) {
		let to = angle + (turn / 180) * Math.PI;
		let spot = { x: hero.x + Math.cos(to) * OTTER.round, y: hero.y + Math.sin(to) * OTTER.round };
		if (between(otter, spot) > OTTER.least && isClear(room, otter, spot)) return spot;
	}
	return null;
}

/** Starts a slide. Without room for one it waits in its place for a roll all the same. */
function slide(game: Game, otter: WaitingMount, meeting: Meeting): void {
	let goal = nextSpot(game, otter);
	Object.assign(meeting, { time: 0, isAnswered: false });
	if (goal === null) return;
	Object.assign(meeting, { mood: "dashing", goal, isFacingLeft: goal.x < otter.x });
	game.emit("mount-startled", otter);
}

/** Notes a roll of the character that began after the slide did, once for each. */
function answer(game: Game, otter: WaitingMount, meeting: Meeting): void {
	let { action } = game.hero;
	if (meeting.isAnswered || action.kind !== "dodge" || action.time > meeting.time) return;
	meeting.isAnswered = true;
	meeting.rolls += 1;
	game.emit("mount-played", otter);
}

/** Advances the otter: it plays with whoever is near, waits when they go, and remembers their rolls. */
export function stepOtter(
	game: Game,
	otter: WaitingMount,
	meeting: Meeting,
	seconds: number,
): void {
	if (meeting.mood === "open") return;
	let { hero, room } = game;
	if (meeting.isPlaying) answer(game, otter, meeting);
	if (meeting.mood === "dashing") {
		let { goal } = meeting;
		let way = directionTo(otter, goal);
		let isThere = stepTo(room, otter, goal, way, OTTER.speed * seconds);
		if (isThere || meeting.time > OTTER.longest) meeting.mood = "waiting";
		return;
	}
	let far = between(otter, hero);
	if (far > OTTER.far) meeting.isPlaying = false;
	if (meeting.rolls >= OTTER.rolls) {
		Object.assign(meeting, { mood: "open", isPlaying: false, time: 0 });
		game.emit("mount-opened", otter);
		return;
	}
	if (!meeting.isPlaying) {
		if (far > OTTER.near) return;
		meeting.isPlaying = true;
		slide(game, otter, meeting);
		return;
	}
	if (meeting.time >= OTTER.every) slide(game, otter, meeting);
}
