/**
 * The rooms of the dungeon with a light of their own, which show whole whatever the character can see: where people
 * live, and where a crowd or somebody great has to be seen coming. The room of a boss lights up once it sees the
 * character, and every other room keeps its dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "../types";

import { isBoss } from "../foes/bosses";

import { isIn } from "./leavings";

/** The kinds of room with a light of their own. */
export const LIT = ["safe", "hall", "court", "sanctuary", "lair", "city"] as const;

/** Whether a room is lit, so whoever is in it can always be seen. */
export function isLitRoom({ world }: Pick<Room, "world">): boolean {
	return world !== undefined && (LIT as ReadonlyArray<string>).includes(world.kind);
}

/** The rooms whose boss has seen the character, which stay lit after it falls. */
const ROUSED = new WeakSet<Room>();

/** What a boss does to the dark of its room: nothing yet, light it up, dim that light, or put it out for a moment. */
export type BossLight = "none" | "lit" | "dimmed" | "out";

/** Lights a room up once a boss in it is awake. Each step asks for it. */
export function rouseLight(room: Room): void {
	if (ROUSED.has(room)) return;
	if (room.foes.some(({ action, species }) => isBoss(species) && action.kind !== "idle")) {
		ROUSED.add(room);
	}
}

/** Gives a room that takes the place of another one the light its boss gave it. */
export function passLight(from: Room, to: Room): void {
	if (ROUSED.has(from)) ROUSED.add(to);
}

/**
 * The light a room has because of its boss, for whoever stands at a point. It goes out while Fenrir hides in the
 * dark, and dims inside the night Nidhogg breathes, since both fight with it. A boss asleep again gives none.
 */
export function bossLightAt(room: Room, at: Vector): BossLight {
	if (!ROUSED.has(room)) return "none";
	let boss = room.foes.find(({ species }) => isBoss(species));
	if (boss?.action.kind === "idle") return "none";
	if (boss?.species === "fenrir" && boss.mind?.hidden === true) return "out";
	return isIn(room, "shade", at) ? "dimmed" : "lit";
}
