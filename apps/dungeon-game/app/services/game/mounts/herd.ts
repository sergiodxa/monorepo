/**
 * The animals at the ranch: loose and together in one field, each at its own pace. They wander, rest beside one
 * another and stand still for whoever comes up to them, so the button always finds the one the player goes to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Room, Vector } from "../types";

import { directionTo } from "../combat";
import { TILE } from "../floor";
import { fits, move } from "../movement";
import { FIELD } from "../ranch-map";

import type { MountId } from "./kinds";

import { GRAZING } from "./balance";

/** An animal in the field. */
export interface Grazer extends Vector {
	mount: MountId;
	isFacingLeft: boolean;
	isMoving: boolean;
	/** Whether it runs to where it goes. */
	isRunning: boolean;
	/** Pixels it has walked, which is the moment of its gait. */
	walked: number;
	goal: Vector | null;
	/** Seconds left of its rest, or before it gives up on where it was going. */
	pause: number;
}

/** The animals in the field, and the chance that moves them. */
export interface Herd {
	grazers: Grazer[];
	readonly chance: SeededRandom;
}

/** The tries to find a free spot, and how far from the edges of the field one is, in pixels. */
const SPOT = { tries: 16, side: 16, top: 24, bottom: 10 } as const;

/** An empty field. Its chance is its own, so no other thing of a playthrough changes with the animals. */
export function createHerd(seed: number): Herd {
	return { grazers: [], chance: createRandom(`${seed}/herd`) };
}

/** How far a point is from another. */
function between(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/** Whether two animals at these points would cover each other. They are drawn from the side, much longer than tall. */
function isCrowded(one: Vector, other: Vector): boolean {
	let { across, down } = GRAZING.space;
	return Math.hypot((one.x - other.x) / across, (one.y - other.y) / down) < 1;
}

/** Any point of the field. */
function anywhere(chance: SeededRandom): Vector {
	return {
		x: chance.float(
			FIELD.column * TILE + SPOT.side,
			(FIELD.column + FIELD.columns) * TILE - SPOT.side,
		),
		y: chance.float(FIELD.row * TILE + SPOT.top, (FIELD.row + FIELD.rows) * TILE - SPOT.bottom),
	};
}

/** Whether a point is in the field, clear of its edges. */
function isInside({ x, y }: Vector): boolean {
	let { column, columns, row, rows } = FIELD;
	return (
		x >= column * TILE + SPOT.side &&
		x <= (column + columns) * TILE - SPOT.side &&
		y >= row * TILE + SPOT.top &&
		y <= (row + rows) * TILE - SPOT.bottom
	);
}

/** A free spot for an animal, often beside another one, or null when it finds none. */
function spotFor(room: Room, { chance, grazers }: Herd, self: Grazer | null): Vector | null {
	let others = grazers.filter((one) => one !== self);
	for (let index = 0; index < SPOT.tries; index++) {
		let friend =
			others.length > 0 && chance.bool(GRAZING.together) ? chance.pick(others) : undefined;
		let at = anywhere(chance);
		if (friend !== undefined) {
			let side = chance.bool(0.5) ? 1 : -1;
			at = { x: friend.x + side * GRAZING.beside, y: friend.y + chance.float(-6, 6) };
		}
		let isTaken = others.some((one) => isCrowded(one.goal ?? one, at));
		if (!isTaken && isInside(at) && fits(room, at)) return at;
	}
	return null;
}

/** Brings to the field whoever the character has found and is not there yet. */
export function fillField({
	herd,
	progress,
	room,
}: Pick<Game, "herd" | "progress" | "room">): void {
	if (room.isRanch !== true) return;
	let { chance, grazers } = herd;
	for (let mount of progress.mounts.found) {
		if (grazers.some((one) => one.mount === mount)) continue;
		let at = spotFor(room, herd, null) ?? anywhere(chance);
		grazers.push({
			mount,
			...at,
			isFacingLeft: chance.bool(0.5),
			isMoving: false,
			isRunning: false,
			walked: 0,
			goal: null,
			pause: chance.float(0, GRAZING.rest[mount].to),
		});
	}
}

/** Takes an animal one step closer to where it goes, and lets it rest when it is there or cannot go on. */
function walk({ room }: Game, grazer: Grazer, chance: SeededRandom, seconds: number): void {
	let { goal, mount } = grazer;
	if (goal === null) return;
	let { x, y } = grazer;
	let pace = grazer.isRunning ? GRAZING.run[mount] : GRAZING.walk[mount];
	let distance = Math.min(pace * seconds, between(grazer, goal));
	let way = directionTo(grazer, goal);
	move(room, grazer, { x: way.x * distance, y: way.y * distance });
	let walked = Math.hypot(grazer.x - x, grazer.y - y);
	grazer.walked += walked;
	grazer.isMoving = true;
	if (Math.abs(way.x) > 0.2) grazer.isFacingLeft = way.x < 0;
	let isStuck = walked < distance * 0.1;
	if (between(grazer, goal) > 1 && !isStuck && grazer.pause > 0) return;
	let { from, to } = GRAZING.rest[mount];
	Object.assign(grazer, { goal: null, isMoving: false, pause: chance.float(from, to) });
}

/** Advances the animals of the field. The ones the character is beside stay where they are and look at them. */
export function stepHerd(game: Game, seconds: number): void {
	let { herd, hero, room } = game;
	if (room.isRanch !== true) return;
	let { chance, grazers } = herd;
	for (let grazer of grazers) {
		grazer.isMoving = false;
		if (between(grazer, hero) < GRAZING.heeds) {
			Object.assign(grazer, { goal: null, isFacingLeft: hero.x < grazer.x });
			grazer.pause = Math.max(grazer.pause, GRAZING.stays);
			continue;
		}
		grazer.pause -= seconds;
		if (grazer.goal !== null) walk(game, grazer, chance, seconds);
		else if (grazer.pause <= 0) {
			grazer.goal = spotFor(room, herd, grazer);
			grazer.isRunning = chance.bool(GRAZING.runs[grazer.mount]);
			grazer.pause = grazer.goal === null ? GRAZING.stays : GRAZING.longest;
		}
	}
}
