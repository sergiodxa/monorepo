/**
 * The way a person walks through a room: around walls, water and pillars, and also around the spikes, the
 * spores, the puffballs, the webs and the poison anyone would keep their feet away from while another way is left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "../services/game/types";

import { SPEED } from "../services/game/balance";
import { directionTo } from "../services/game/combat";
import { isSolid, sizeOf, STEPS, TILE } from "../services/game/floor";
import { standingOn, wayTo } from "../services/game/movement";
import { BELT, beltAt } from "../services/game/styles/bronze/belts";
import { BRONZE } from "../services/game/styles/bronze/style";
import { LOOM } from "../services/game/styles/loom/style";
import { webAt } from "../services/game/styles/loom/webs";
import { PUFFS } from "../services/game/styles/marsh/puffs";
import { MARSH } from "../services/game/styles/marsh/style";
import { isPoisoned } from "../services/game/styles/reef/pools";
import { REEF } from "../services/game/styles/reef/style";
import { laidIn } from "../services/game/styles/style";
import { groundAt } from "../services/game/world/conditions";

/** How far from the middle of a puffball somebody keeps their feet, in pixels. */
const PUFF_ROOM = PUFFS.foot + 3;

/** Whether the detail of a room makes a point one to keep off, which it shows all the time: a puffball, a web, poison. */
export function isMarred(room: Room, at: Vector): boolean {
	let spent = room.world?.detail?.spent ?? [];
	let puffs = laidIn(room, MARSH)?.things ?? [];
	if (
		puffs.some(
			(puff, index) =>
				!spent.includes(index) && Math.hypot(puff.x - at.x, puff.y - at.y) <= PUFF_ROOM,
		)
	)
		return true;
	let webs = laidIn(room, LOOM);
	if (webs !== null && webAt(webs, at, spent) >= 0) return true;
	let pools = laidIn(room, REEF);
	return pools !== null && isPoisoned(pools, at);
}

/** Whether the ground of a point itself hurts: spikes or spores. */
function isHarsh(room: Room, at: Vector): boolean {
	let ground = groundAt(room, at);
	return ground === "^" || ground === "%";
}

/** Whether nobody would choose to step on a point. */
export function isNasty(room: Room, at: Vector): boolean {
	return isHarsh(room, at) || isMarred(room, at);
}

/** Whether a room has anything to keep off. */
function hasNasty({ world }: Room): boolean {
	if (world === undefined) return false;
	let isDetailed = world.detail !== null && ["marsh", "loom", "reef"].includes(world.detail.style);
	return isDetailed || world.ground.some((row) => /[%^]/.test(row));
}

/** The direction to walk in to reach a point over the spots that somebody accepts, or null when none leads there. */
function wayOver(
	room: Room,
	from: Vector,
	to: Vector,
	accepts: (spot: Vector) => boolean,
): Vector | null {
	let { columns, rows } = sizeOf(room);
	/** The index of the tile under a figure's feet, counting along the rows. */
	function tileUnder({ x, y }: Vector): number {
		return Math.floor((y - 3) / TILE) * columns + Math.floor(x / TILE);
	}
	let start = tileUnder(from);
	if (start === tileUnder(to)) return directionTo(from, to);
	let reached = new Set([tileUnder(to)]);
	for (let tile of reached) {
		for (let { x, y } of Object.values(STEPS)) {
			let next = tile + y * columns + x;
			let row = Math.floor(next / columns);
			if (row < 0 || row >= rows || (y === 0 && row !== Math.floor(tile / columns))) continue;
			let middle = standingOn(tile % columns, Math.floor(tile / columns));
			if (next === start) return directionTo(from, middle);
			let spot = standingOn(next % columns, row);
			if (!isSolid(room, spot.x, spot.y) && accepts(spot)) reached.add(next);
		}
	}
	return null;
}

/**
 * The direction to walk in to reach a point, keeping off whatever is nasty when there is a way. Where a web or a
 * puffball closes every one, it goes through that before it steps on the spikes.
 */
function clearWay(room: Room, from: Vector, to: Vector): Vector {
	if (!hasNasty(room)) return wayTo(room, from, to);
	return (
		wayOver(room, from, to, (spot) => !isNasty(room, spot)) ??
		wayOver(room, from, to, (spot) => !isHarsh(room, spot)) ??
		wayTo(room, from, to)
	);
}

/** The direction to hold on a moving belt to end up going some way: a little against it. */
function againstBelt(room: Room, from: Vector, way: Vector): Vector {
	let belts = laidIn(room, BRONZE);
	let belt = belts === null ? null : beltAt(belts, from);
	if (belt === null) return way;
	let drift = (belt.way * BELT.speed) / SPEED.walk;
	let x = way.x - (belt.along === "x" ? drift : 0);
	let y = way.y - (belt.along === "y" ? drift : 0);
	let length = Math.hypot(x, y);
	return length === 0 ? way : { x: x / length, y: y / length };
}

/**
 * The direction to walk in to reach a point, keeping off whatever is nasty when there is another way, and making up
 * for the belt underfoot.
 */
export function carefulWay(room: Room, from: Vector, to: Vector): Vector {
	return againstBelt(room, from, clearWay(room, from, to));
}
