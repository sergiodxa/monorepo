/**
 * How each animal is met, which shows what it is good at: the capybara only waits, the hare runs from
 * whoever comes close, and the armadillo stays in a ball until its room is quiet. None of them can be hurt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Room, Vector } from "../types";

import { fits, move } from "../movement";
import { sizeOf, TILE } from "../world/geometry";
import { SAFE_GROUND } from "../world/groups";

import type { WaitingMount } from "./state";

import { ARMADILLO, HARE } from "./balance";
import { animalIn } from "./finding";

/** What an animal is doing while the character is in its room. It begins again whenever they come back. */
export interface Meeting {
	/** Where it is: waiting, in the middle of a dash, or open for whoever wants to calm it. */
	mood: "waiting" | "dashing" | "open";
	/** Seconds in this mood. */
	time: number;
	/** Seconds since it first ran from the character, or null while it never did. */
	startled: number | null;
	/** How many times it ran, which is how tired it is. */
	dashes: number;
	/** Where a dash goes. */
	heading: Vector;
	isFacingLeft: boolean;
}

/** An animal nobody has bothered yet. */
function undisturbed(): Meeting {
	return {
		mood: "waiting",
		time: 0,
		startled: null,
		dashes: 0,
		heading: { x: 0, y: 0 },
		isFacingLeft: false,
	};
}

/** How many ways a hare looks before it dashes. */
const WAYS = 16;

/** How close to the character a hare never passes, in pixels. */
const BERTH = 22;

/** How far apart two points are. */
function between(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/** How far a place is from the closest side of its room, in pixels. */
function insideBy(room: Room, { x, y }: Vector): number {
	let { columns, rows } = sizeOf(room);
	return Math.min(x, y, columns * TILE - x, rows * TILE - y);
}

/** Whether an animal would step there: dry ground, with nothing sharp, and no closer to a door than it was. */
function isGood(room: Room, from: Vector, at: Vector): boolean {
	if (insideBy(room, at) < Math.min(HARE.edge, insideBy(room, from))) return false;
	let [column, row] = [Math.floor(at.x / TILE), Math.floor((at.y - 1) / TILE)];
	return fits(room, at) && SAFE_GROUND.includes(room.world?.ground[row]?.[column] ?? ".");
}

/**
 * The way that leaves a hare the furthest from the character after one dash, without going through them. In a
 * corner it comes back past them, and it only stays when there is nowhere to run.
 */
function wayOut({ hero, room }: Game, from: Vector): Vector {
	let best = { x: 0, y: 0 };
	let furthest = 0;
	for (let index = 0; index < WAYS; index++) {
		let turn = (index / WAYS) * Math.PI * 2;
		let way = { x: Math.cos(turn), y: Math.sin(turn) };
		let end = { x: from.x, y: from.y };
		for (let far = 4; far <= HARE.speed * HARE.dash; far += 4) {
			let next = { x: from.x + way.x * far, y: from.y + way.y * far };
			if (!isGood(room, from, next) || between(next, hero) < BERTH) break;
			end = next;
		}
		if (between(from, end) < HARE.least || between(end, hero) <= furthest) continue;
		best = way;
		furthest = between(end, hero);
	}
	return best;
}

/** Loses the animal of a room, which waits again on another floor. */
function lose(game: Game, { room }: WaitingMount): void {
	let { floor, hero, progress, rooms } = game;
	let { mounts } = progress;
	mounts.waiting = mounts.waiting.filter((one) => one.floor !== floor || one.room !== room);
	delete rooms[room]?.animal;
	game.emit("mount-away", hero);
}

/** Runs from whoever comes near, one dash at a time, until it is caught or tired of it. */
function stepHare(game: Game, hare: WaitingMount, meeting: Meeting, seconds: number): void {
	let { hero, room } = game;
	if (meeting.startled !== null) meeting.startled += seconds;
	if ((meeting.startled ?? 0) > HARE.patience) {
		lose(game, hare);
		return;
	}
	if (meeting.mood === "dashing") {
		let { x, y } = meeting.heading;
		let next = { x: hare.x + x * HARE.speed * seconds, y: hare.y + y * HARE.speed * seconds };
		let isStopped =
			!isGood(room, hare, next) || move(room, hare, { x: next.x - hare.x, y: next.y - hare.y });
		if (isStopped || meeting.time >= HARE.dash) Object.assign(meeting, { mood: "open", time: 0 });
		return;
	}
	let rest = meeting.dashes * HARE.tires;
	let isBreathing = meeting.startled !== null && meeting.time < rest;
	if (isBreathing || between(hare, hero) > HARE.near) return;
	meeting.startled ??= 0;
	meeting.time = 0;
	meeting.heading = wayOut(game, hare);
	if (meeting.heading.x === 0 && meeting.heading.y === 0) {
		meeting.mood = "open";
		return;
	}
	meeting.mood = "dashing";
	meeting.dashes += 1;
	meeting.isFacingLeft = meeting.heading.x < 0;
	game.emit("mount-startled", hare);
}

/** Stays in a ball until nobody fights in its room and somebody waits beside it with calm. */
function stepArmadillo(game: Game, armadillo: WaitingMount, meeting: Meeting): void {
	let { hero, room, running } = game;
	let far = between(armadillo, hero);
	let isLoud = running || hero.action.kind === "swing" || hero.action.kind === "spin";
	let isAlone = room.foes.length > 0 || far > ARMADILLO.far;
	if (meeting.mood === "open") {
		if (isAlone || isLoud) Object.assign(meeting, { mood: "waiting", time: 0 });
		return;
	}
	if (isAlone || isLoud || far > ARMADILLO.near) meeting.time = 0;
	if (meeting.time < ARMADILLO.wait) return;
	Object.assign(meeting, { mood: "open", time: 0, isFacingLeft: hero.x < armadillo.x });
	game.emit("mount-opened", armadillo);
}

/** Whether the button would calm the animal of a room now. */
export function isApproachable(room: Pick<Room, "animal">, { kind }: WaitingMount): boolean {
	return kind === "capybara" || room.animal?.mood === "open";
}

/** Advances the animal of the room, and loses the one the character startled and walked away from. */
export function stepMeeting(game: Game, seconds: number): void {
	let { floor, place, progress, room, rooms } = game;
	if (place !== "floor") return;
	let left = progress.mounts.waiting.find(
		(one) =>
			one.floor === floor && one.room !== room.id && rooms[one.room]?.animal?.startled != null,
	);
	if (left !== undefined) lose(game, left);
	let animal = animalIn(game, room);
	if (animal === null || animal.kind === "capybara") return;
	let meeting = (room.animal ??= undisturbed());
	meeting.time += seconds;
	if (animal.kind === "hare") stepHare(game, animal, meeting, seconds);
	else stepArmadillo(game, animal, meeting);
}
