/**
 * A floor a king has taken: its own in every room and the king before the stairs down. Each room the character
 * leaves fills again while the king stands, with foes that leave a small crystal and no items.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Taken } from "../economy/taken";
import type { Game } from "../engine";
import type { Foe, FoeSpecies, Progress, Room, Vector } from "../types";
import type { RoomKind } from "../world/types";

import { takenOn } from "../economy/taken";
import { TILE } from "../floor";
import { createFoe } from "../foes/create";
import { habitatOf } from "../foes/parties";
import { hasName } from "../foes/state";
import { findSpot } from "../world/groups";
import { stratumOf } from "../world/strata";

import type { KingSpecies } from "./kinds";

import { COURT, GARRISON, VISIT } from "./balance";
import { isKing } from "./kinds";
import { KING_RECORDS } from "./kings";
import { variantOf } from "./melting";
import { groundOf, seat } from "./placing";
import { reignAt } from "./reign";

/** The kinds of room that hold a garrison, and fill again with it. */
const HELD: ReadonlySet<RoomKind | undefined> = new Set<RoomKind>(["combat", "hazard", "nest"]);

/** Whoever holds the rooms of a king: its court, or common slimes and those of the floor for one that has none. */
function garrisonOf(
	seed: number,
	{ world }: Pick<Progress, "world">,
	{ floor, king, room }: { floor: number; king: KingSpecies; room: number },
): FoeSpecies[] {
	let { court, waits = COURT.waits } = KING_RECORDS[king];
	let { style } = stratumOf(seed, floor, world);
	let kinds = court.length > 0 ? court : [variantOf(style), "slime" as const];
	let random = createRandom(seed).derive(`garrison-${floor}-${room}`);
	let more = court.length > 0 ? waits - COURT.waits : 0;
	let count = Math.max(GARRISON.few, random.int(GARRISON.least, GARRISON.most) + more);
	return Array.from({ length: count }, (_, index) => kinds[index % kinds.length]!);
}

/** Puts one of a garrison in its room, away from whoever and whatever is there. */
function post(room: Room, species: FoeSpecies, at: { floor: number; seed: number }): Foe {
	let id = room.foes.reduce((most, foe) => Math.max(most, foe.id), 0) + 1;
	let random = createRandom(at.seed).derive(`post-${at.floor}-${room.id}-${id}`);
	let taken = [...room.foes, ...room.fixtures, ...(room.world?.fixtures ?? [])];
	let spot = findSpot(groundOf(room, habitatOf(species)), taken, random);
	let foe = createFoe(id, species, spot, { floor: at.floor });
	foe.might *= reignAt(at.floor).garrison;
	room.foes.push(foe);
	return foe;
}

/** The place in front of the stairs, or null when the floor there cannot be stood on. */
function beforeStairs(room: Room): Vector | null {
	let stairs = room.fixtures.find(({ kind }) => kind === "stairs-down");
	if (stairs === undefined) return null;
	let at = { x: stairs.x, y: stairs.y + VISIT.before };
	let tile = groundOf(room)[Math.floor(at.y / TILE)]?.[Math.floor(at.x / TILE)];
	return tile === "." ? at : null;
}

/** Fills a new floor with the garrison of the king that took it, and seats the king by the stairs down. */
export function occupy(
	seed: number,
	{ world }: Pick<Progress, "world">,
	{ floor, rooms, taken }: { floor: number; rooms: Room[]; taken: Taken },
): void {
	let king = taken.species;
	for (let room of rooms) {
		if (!HELD.has(room.world?.kind)) continue;
		room.foes = [];
		if (room.world !== undefined) room.world.shut = false;
		for (let species of garrisonOf(seed, { world }, { floor, king, room: room.id }))
			post(room, species, { floor, seed });
	}
	let throne = rooms.find(({ fixtures }) => fixtures.some(({ kind }) => kind === "stairs-down"));
	if (throne === undefined) return;
	let { style } = stratumOf(seed, floor, world);
	let random = createRandom(seed).derive(`throne-${floor}-${taken.id}`);
	seat(throne, king, { at: beforeStairs(throne), floor, random, style });
}

/** The king of the floor while it stands, which a floor walked before it came never has. */
function rulerOf({ floor, progress, rooms }: Game): KingSpecies | null {
	let taken = takenOn(progress.economy, floor);
	if (taken === null) return null;
	let isThere = rooms.some(({ foes }) =>
		foes.some(({ rival, species }) => rival === undefined && isKing(species)),
	);
	return isThere ? taken.species : null;
}

/**
 * Fills again every room the character is not in, up to its garrison. A room with somebody of a name of their
 * own, or with the prey of a mission, stays theirs.
 */
export function refill(game: Game): void {
	let king = rulerOf(game);
	if (king === null) return;
	let { floor, progress, room: here, rooms, seed } = game;
	for (let room of rooms) {
		if (room === here || !HELD.has(room.world?.kind)) continue;
		if (room.foes.some((foe) => hasName(foe) || foe.isMission === true)) continue;
		let garrison = garrisonOf(seed, progress, { floor, king, room: room.id });
		for (let species of garrison.slice(room.foes.length)) {
			let foe = post(room, species, { floor, seed });
			Object.assign(foe, { isSpawned: true, serves: true });
		}
	}
}
