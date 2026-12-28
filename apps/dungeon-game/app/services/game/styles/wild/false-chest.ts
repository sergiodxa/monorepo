/**
 * Puts the mimics on the floors: one waits now and then in a room without a chest, on a tile where no chest is
 * ever placed, so a player who knows the dungeon can tell it from the real ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Progress, Room, Vector } from "../../types";

import { createFoe } from "../../foes/create";
import { hasName } from "../../foes/state";
import { isWanderer } from "../../foes/wanderers";
import { TILE } from "../../world/geometry";
import { isFight, maskOf, SAFE_GROUND } from "../../world/groups";
import { hasBoss, isCity, isThreshold } from "../../world/strata";

import { MIMICS } from "./mimic";

/** The middle of a room, which is where a real chest goes when it can. */
const CHEST = { x: 9 * TILE + 8, y: 7 * TILE + 12 } as const;

/** The rooms whose foes belong to them. */
const KEPT: ReadonlySet<string> = new Set(["champion", "boss", "nest"]);

/** Whether a mimic can wait in a room: an open one with a fight, no chest and nobody with a name. */
function suits({ fixtures, foes, id, world }: Room): boolean {
	if (id === 0 || world === undefined || world.shut || KEPT.has(world.kind)) return false;
	if (!isFight(world.kind) || fixtures.some(({ kind }) => kind === "chest")) return false;
	return !foes.some((foe) => hasName(foe) || isWanderer(foe.species) || foe.isMission === true);
}

/** Whether something that turns up on some days can wait in a room, and has a place there. */
export function hasRoomFor(room: Room): boolean {
	return suits(room) && spotsIn(room).length > 0;
}

/** The free places of a room for it, away from everything else and from where a chest would stand. */
export function spotsIn({ fixtures, foes, tiles, world }: Room): Vector[] {
	if (world === undefined) return [];
	let others = [...fixtures, ...world.fixtures, ...foes];
	return maskOf(tiles, world.ground, SAFE_GROUND).flatMap((line, row) =>
		Array.from(line).flatMap((tile, column) => {
			let spot = { x: column * TILE + 8, y: row * TILE + 12 };
			let isInside = column > 2 && column < line.length - 3 && row > 3 && row < tiles.length - 2;
			if (tile !== "." || !isInside) return [];
			if (Math.hypot(spot.x - CHEST.x, spot.y - CHEST.y) < MIMICS.chest) return [];
			let isApart = others.every(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) >= MIMICS.apart);
			return isApart ? [spot] : [];
		}),
	);
}

/**
 * Puts a mimic on a floor, on some days. It comes after everybody else and has a stream of chance of its own, so
 * the rest of the floor is the one it would be without it.
 */
export function placeMimic(
	seed: number,
	{ day }: Pick<Progress, "day">,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): void {
	if (floor < MIMICS.from || isCity(floor) || hasBoss(floor) || isThreshold(floor)) return;
	let random = createRandom(seed).derive(`mimic-${floor}-${day}`);
	if (!random.bool(MIMICS.chance)) return;
	let places = rooms.filter(hasRoomFor);
	if (places.length === 0) return;
	let room = random.pick(places);
	let id = room.foes.reduce((most, foe) => Math.max(most, foe.id), 0) + 1;
	room.foes.push(createFoe(id, "mimic", random.pick(spotsIn(room)), { floor }));
}
