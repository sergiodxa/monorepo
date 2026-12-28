/**
 * Where a spell or an arrow goes. A tap sends it the way the character looks, and holding its button
 * aims it, with the right stick, a finger, or whatever moves the character. All of them have a light
 * pull toward a foe close to the line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Room, Vector } from "../types";

import { directionTo } from "../combat";
import { isSpellClear, stopsSpell } from "../floor";
import { isBeaten, isUnseen } from "../foes/state";

import { AIM_ASSIST, AIM_GROWS, AIM_LINGER, KEYS_LIFT, TAP } from "./balance";

/** How far the stick has to be pushed to count as aiming. */
const STICK = 0.35;

/** The cosine of how much a way has to turn for the distance to start over: a quarter of a turn. */
const TURNS = 0.1;

/** A direction one unit long, or null for one too short to mean anything. */
function unit({ x, y }: Vector, least = 0): Vector | null {
	let length = Math.hypot(x, y);
	return length <= least ? null : { x: x / length, y: y / length };
}

/** What decides a direction: the character's front, what moves them, or the right stick or a finger. */
export type AimedBy = keyof typeof AIM_ASSIST;

/** A direction, and what decided it, which sets how far from it a foe can be. */
export interface Pointing {
	direction: Vector;
	by: AimedBy;
	/** How far of all it can reach, from 0 to 1, once the player chose where; it grows as they point. */
	far?: number;
}

/** What the player points with in a step. */
export interface PointerInput {
	/** Where the right stick or a finger points, or null. */
	stick: Vector | null;
	/** What moves the character, which aims instead while a button is held. */
	move: Vector;
	/** Whether the finger is back on the button, so letting go does nothing. */
	cancel?: boolean;
}

/** Whether a way is what is left of a diagonal after one of its two keys comes up. */
function isLeftOf(way: Vector, before: Vector): boolean {
	let isStraight = way.x === 0 || way.y === 0;
	let wasDiagonal = Math.abs(Math.abs(before.x) - Math.abs(before.y)) < 1e-6;
	return isStraight && wasDiagonal && way.x * before.x + way.y * before.y > 0;
}

/**
 * The aim of one button, from its press until it is let go. The last way pointed stays, so the aim
 * holds once the keys or the stick are at rest.
 */
export class Pointer {
	/** Whether letting go now does nothing. */
	isDropped = false;
	#time = 0;
	#by: AimedBy = "front";
	#way: Vector | null = null;
	/** The way before the one of now, and for how long the one of now has been held. */
	#before: Vector | null = null;
	#kept = 0;
	/** Seconds pointed the same way, which send further what lands on the floor. */
	#pointed = 0;

	/** Starts over, for a button that goes down. */
	begin(): void {
		this.isDropped = false;
		this.#time = 0;
		this.#by = "front";
		this.#way = null;
		this.#before = null;
		this.#kept = 0;
		this.#pointed = 0;
	}

	/** Makes letting go before the next step do nothing, for a screen that opens meanwhile. */
	drop(): void {
		this.isDropped = true;
	}

	/** Reads what points for a step with the button held. */
	step({ cancel = false, move, stick }: PointerInput, seconds: number): void {
		this.#time += seconds;
		this.isDropped = cancel;
		this.#pointed = this.#way === null || cancel ? 0 : this.#pointed + seconds;
		if (cancel || stick !== null) {
			this.#by = "stick";
			this.#way = stick;
			this.#before = null;
			return;
		}
		if (this.#by === "stick" || !this.isHeld) return;
		this.#turn(unit(move, STICK), seconds);
	}

	/** Whether the button has been down for longer than a tap. */
	get isHeld(): boolean {
		return this.#time >= TAP;
	}

	/** Whether where it goes is being chosen, which is when it shows. */
	get isAiming(): boolean {
		return !this.isDropped && (this.isHeld || this.#way !== null);
	}

	/** Whether the player chose where it goes, held for longer than a tap. */
	get isChosen(): boolean {
		return this.isHeld && this.#way !== null;
	}

	/** Whether what moves the character aims instead, so they stay in place. */
	get isStill(): boolean {
		return this.isHeld && this.#by !== "stick";
	}

	/** Where it points, or the character's front until the player chooses. */
	pointing(front: Vector): Pointing {
		if (this.#way === null) return { direction: unit(front) ?? { x: 0, y: 1 }, by: "front" };
		let far = Math.min(1, this.#pointed / AIM_GROWS);
		return { direction: this.#settled ?? this.#way, by: this.#by, far };
	}

	/** The diagonal whose keys are coming up one after the other, or the way of now. */
	get #settled(): Vector | null {
		let [before, way] = [this.#before, this.#way];
		if (before === null || way === null || this.#kept >= KEYS_LIFT) return way;
		return isLeftOf(way, before) ? before : way;
	}

	/** Turns to where the keys or the left stick point; at rest, the last way stays. */
	#turn(way: Vector | null, seconds: number): void {
		if (way === null) {
			this.#way = this.#settled;
			this.#before = null;
			return;
		}
		this.#by = "move";
		if (this.#way !== null && way.x === this.#way.x && way.y === this.#way.y) {
			this.#kept += seconds;
			return;
		}
		this.#before = this.#settled;
		if (this.#before !== null && way.x * this.#before.x + way.y * this.#before.y < TURNS) {
			this.#pointed = 0;
		}
		this.#way = way;
		this.#kept = 0;
	}
}

/** Remembers where the right stick pointed for a moment after it is let go. */
export class Aim {
	/** The aim of the bow while it is drawn. */
	readonly bow = new Pointer();
	#stick: Vector | null = null;
	#left = 0;

	/** Reads the stick, and counts down the aim it left. */
	step(stick: Vector | undefined, seconds: number): void {
		let pointed = stick === undefined ? null : unit(stick, STICK);
		if (pointed !== null) [this.#stick, this.#left] = [pointed, AIM_LINGER];
		else if ((this.#left -= seconds) <= 0) this.#stick = null;
	}

	/** Forgets a stick already let go, once something went where it pointed. */
	spend(): void {
		this.#stick = null;
	}

	/** The way the stick points or has just pointed, or null when the character's front decides. */
	get stick(): Vector | null {
		return this.#stick;
	}
}

/** Where a spell is going, and the foe it was pulled toward, if any. */
export interface Target {
	direction: Vector;
	foe: Foe | null;
	/** How far of all it can reach the player chose, from 0 to 1; missing for a tap. */
	far?: number;
}

/**
 * Aims from a point: at the nearest foe within range and close to the direction, with nothing solid
 * between, or straight ahead without one. A foe to a side counts as further, so the one in front wins,
 * by more with the arrow keys, where the player turned toward it. One out of sight is left alone.
 */
export function aimAt(
	{ foes, from, room }: { room: Room; from: Vector; foes: ReadonlyArray<Foe> },
	{ by, direction, far, range }: Pointing & { range: number },
): Target {
	let widest = AIM_ASSIST[by];
	let found: Foe | null = null;
	let closest = Infinity;
	for (let foe of foes) {
		if (isBeaten(foe) || isUnseen(foe)) continue;
		let distance = Math.hypot(foe.x - from.x, foe.y - from.y);
		let way = directionTo(from, foe);
		let ahead = way.x * direction.x + way.y * direction.y;
		if (distance > range || ahead < Math.cos(widest)) continue;
		let aside = by === "move" ? 1 + (2 * Math.acos(Math.min(1, ahead))) / widest : 1;
		let far = (distance / ahead) * aside;
		if (far >= closest || !isSpellClear(room, from, foe)) continue;
		[found, closest] = [foe, far];
	}
	return {
		direction: found === null ? direction : directionTo(from, found),
		foe: found,
		...(far === undefined ? {} : { far }),
	};
}

/** The furthest point in a direction, up to a distance, before something solid. */
export function pointAhead(room: Room, from: Vector, direction: Vector, distance: number): Vector {
	let point = { x: from.x, y: from.y };
	for (let gone = 4; gone <= distance; gone += 4) {
		let next = { x: from.x + direction.x * gone, y: from.y + direction.y * gone };
		if (stopsSpell(room, next.x, next.y)) break;
		point = next;
	}
	return point;
}

/** The foes from the nearest to a point to the furthest. */
export function nearestTo(point: Vector, foes: ReadonlyArray<Foe>): Foe[] {
	/** How far a foe is from the point. */
	function distance({ x, y }: Foe): number {
		return Math.hypot(x - point.x, y - point.y);
	}
	return Array.from(foes).sort((one, other) => distance(one) - distance(other));
}
