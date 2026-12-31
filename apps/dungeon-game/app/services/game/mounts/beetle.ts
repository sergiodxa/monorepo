/**
 * Meeting the glowing beetle: it flies off to another corner when somebody comes near, and its light shows where it
 * went. After a few flights it stays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Vector } from "../types";

import { standingOn } from "../movement";
import { sizeOf, TILE } from "../world/geometry";

import type { Meeting } from "./meeting";
import type { WaitingMount } from "./state";

import { BEETLE } from "./balance";
import { between, isGood } from "./steps";

/** The places a beetle can walk to from where it is, so the character reaches every one it flies to. */
function placesAround({ room }: Game, beetle: Vector): Vector[] {
	let { columns } = sizeOf(room);
	let seen = new Set<number>();
	let places: Vector[] = [];
	let open = [[Math.floor(beetle.x / TILE), Math.floor((beetle.y - 1) / TILE)] as const];
	while (open.length > 0) {
		let [column, row] = open.pop()!;
		let place = standingOn(column, row);
		if (seen.has(row * columns + column) || !isGood(room, beetle, place)) continue;
		seen.add(row * columns + column);
		places.push(place);
		open.push([column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]);
	}
	return places;
}

/** The corner it flies to next: far from the character, and from where it was before this one. */
function nextCorner(game: Game, beetle: Vector, { home }: Meeting): Vector | null {
	let best: Vector | null = null;
	let furthest = 0;
	for (let place of placesAround(game, beetle)) {
		let far = between(place, game.hero) + Math.min(60, between(place, home)) * 0.5;
		if (far <= furthest || between(place, game.hero) < BEETLE.near) continue;
		best = place;
		furthest = far;
	}
	return best;
}

/** How much of its flight a beetle has done, from 0 to 1. On the ground it is all of it. */
function flown(beetle: Vector, { home, mood, time }: Meeting): number {
	if (mood !== "dashing") return 1;
	return Math.min(1, (time * BEETLE.speed) / Math.max(1, between(home, beetle)));
}

/** Where a beetle is seen, and how high: on its way through the air, or on the floor. */
export function beetleAt(beetle: Vector, meeting: Meeting | undefined): Vector & { high: number } {
	if (meeting === undefined) return { x: beetle.x, y: beetle.y, high: 0 };
	let share = flown(beetle, meeting);
	let { home } = meeting;
	return {
		x: home.x + (beetle.x - home.x) * (meeting.mood === "dashing" ? share : 1),
		y: home.y + (beetle.y - home.y) * (meeting.mood === "dashing" ? share : 1),
		high: Math.sin(share * Math.PI) * BEETLE.high,
	};
}

/** Advances the beetle. Its place is already the end of its flight, so whoever leaves in the middle finds it on the floor. */
export function stepBeetle(game: Game, beetle: WaitingMount, meeting: Meeting): void {
	if (meeting.mood === "open") return;
	if (meeting.mood === "dashing") {
		if (flown(beetle, meeting) < 1) return;
		let isTame = meeting.dashes >= BEETLE.flights;
		Object.assign(meeting, { mood: isTame ? "open" : "waiting", time: 0 });
		if (isTame) game.emit("mount-opened", beetle);
		return;
	}
	if (meeting.time < BEETLE.pause || between(beetle, game.hero) > BEETLE.near) return;
	let corner = nextCorner(game, beetle, meeting);
	if (corner === null) {
		Object.assign(meeting, { mood: "open", time: 0 });
		return;
	}
	game.emit("mount-startled", beetle);
	let home = { x: beetle.x, y: beetle.y };
	let isFacingLeft = corner.x < beetle.x;
	Object.assign(meeting, {
		mood: "dashing",
		time: 0,
		dashes: meeting.dashes + 1,
		home,
		isFacingLeft,
	});
	Object.assign(beetle, corner);
}
