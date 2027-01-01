/**
 * What the rule of a stratum does to whoever is in it: how far they see, how fast they walk, what
 * their stamina does and where lightning runs. Each function answers from the room and a point in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Change } from "../styles/style";
import type { Vector } from "../types";

import { styleNamed } from "../styles/index";

import type { MaybeWorld } from "./geometry";
import type { Ground, RoomWorld, StratumId } from "./types";

import { RULES } from "./balance";
import { sizeOf, TILE } from "./geometry";
import { isIn, LEAVINGS } from "./leavings";

/** What a place changes for the character. Every number but `poison` multiplies the usual one. */
export interface Conditions {
	/** How far the character's light reaches. */
	sight: number;
	/** How fast they walk, run and roll. */
	speed: number;
	/** What every action costs. */
	cost: number;
	/** How fast stamina returns. */
	recovery: number;
	/** How far they are heard. */
	noise: number;
	/** How far a roll or a run in a straight line carries. */
	slide: number;
	/** Seconds of poison this place leaves on them. */
	poison: number;
}

/** A place that changes nothing. */
export const PLAIN: Readonly<Conditions> = {
	sight: 1,
	speed: 1,
	cost: 1,
	recovery: 1,
	noise: 1,
	slide: 1,
	poison: 0,
};

/** Whether a room of the dungeon is at peace: a safe zone, a camp or a city, where nobody fights. */
export function isPeaceful({ kind }: Pick<RoomWorld, "kind">): boolean {
	return kind === "safe" || kind === "camp" || kind === "city";
}

/** Whether a rule applies in a room; the ones at peace are free of them. */
function applies(world: RoomWorld, rule: StratumId): boolean {
	return !isPeaceful(world) && world.rules.includes(rule);
}

/** What covers the floor under a point, puddles included; nothing past the edge of the room. */
export function groundAt(room: MaybeWorld, { x, y }: Vector): Ground {
	if (isIn(room, "puddle", { x, y })) return "~";
	let row = room.world?.ground[Math.floor(y / TILE)];
	return (row?.[Math.floor(x / TILE)] ?? ".") as Ground;
}

/** What the detail of a style changes under a point; nothing in a room without one. */
export function changeAt(room: MaybeWorld, at: Vector): Change {
	let detail = room.world?.detail ?? null;
	if (detail === null) return {};
	return styleNamed(detail.style)?.changes?.(detail.laid, at, detail.spent) ?? {};
}

/** What the place where the character stands does to them. */
export function conditionsAt(
	room: MaybeWorld,
	at: Vector,
	{ isHeavy = false, isDry = false }: { isHeavy?: boolean; isDry?: boolean } = {},
): Conditions {
	let { world } = room;
	if (world === undefined) return PLAIN;
	let { harshness } = world;
	let ground = groundAt(room, at);
	let { cost = 1, noise = 1, recovery = 1, slide = 1 } = changeAt(room, at);
	return {
		sight:
			(applies(world, "caves") ? 1 - RULES.dark * harshness : 1) *
			(isIn(room, "shade", at) ? LEAVINGS.shade : 1),
		speed: wade(room, at, isDry),
		cost: cost * (isHeavy && applies(world, "forge") ? 1 + RULES.heat * harshness : 1),
		recovery: recovery * (applies(world, "frozen") ? 1 - RULES.cold * harshness : 1),
		noise,
		slide: slide * (isIn(room, "frost", at) ? LEAVINGS.slide : 1),
		poison: ground === "%" ? RULES.poison.time : 0,
	};
}

/** The share of its speed that a figure on foot keeps where it stands; what flies ignores it, and so does the water for one that `isDry`. */
export function wade(room: MaybeWorld, at: Vector, isDry = false): number {
	if (room.world === undefined) return 1;
	let { speed: walks = 1 } = changeAt(room, at);
	let grabs = (kind: "ink" | "sprouts") => (isIn(room, kind, at) ? LEAVINGS[kind] : 1);
	let speed = walks * grabs("sprouts") * grabs("ink");
	return groundAt(room, at) === "~" && !isDry
		? speed * (1 - RULES.water.slow * room.world.harshness)
		: speed;
}

/** The stamina a poisoned character loses each second in a room. */
export function poisonDrain(room: MaybeWorld): number {
	return RULES.poison.drain * (room.world?.harshness ?? 0);
}

/** Whether a foe that waits at a point is hidden from sight by the undergrowth. */
export function isHidden(room: MaybeWorld, at: Vector): boolean {
	return groundAt(room, at) === '"';
}

/**
 * Who else a bolt of lightning reaches: everyone standing in the same water as the one it hit, within
 * a distance that grows with the harshness of the place.
 */
export function shockedWith<T extends Vector>(
	room: MaybeWorld,
	hit: Vector,
	others: ReadonlyArray<T>,
): T[] {
	if (room.world === undefined || !isWater(groundAt(room, hit))) return [];
	let reach = RULES.water.reach * (0.5 + room.world.harshness / 2);
	let pool = poolAt(room, hit);
	return others.filter(
		(other) =>
			other !== hit &&
			pool.has(tileOf(room, other)) &&
			Math.hypot(other.x - hit.x, other.y - hit.y) <= reach,
	);
}

/** The index of the tile under a point, counting along the rows. */
function tileOf(room: MaybeWorld, { x, y }: Vector): number {
	return Math.floor(y / TILE) * sizeOf(room).columns + Math.floor(x / TILE);
}

/** Whether lightning runs through a kind of ground: shallow water and deep, which is one pool. */
function isWater(ground: string | undefined): boolean {
	return ground === "~" || ground === "w";
}

/** The tiles of the water a point is in. */
function poolAt(room: MaybeWorld, at: Vector): Set<number> {
	let { columns, rows } = sizeOf(room);
	let pool = new Set([tileOf(room, at)]);
	for (let tile of pool) {
		let [column, row] = [tile % columns, Math.floor(tile / columns)];
		for (let [x, y] of [
			[column + 1, row],
			[column - 1, row],
			[column, row + 1],
			[column, row - 1],
		] as const) {
			let middle = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE };
			let isInside = x >= 0 && y >= 0 && x < columns && y < rows;
			if (isInside && isWater(groundAt(room, middle))) pool.add(y * columns + x);
		}
	}
	return pool;
}
