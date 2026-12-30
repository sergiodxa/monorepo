/**
 * The rooms of the dungeon with a light of their own, which show whole whatever the character can see: where people
 * live, and where a crowd or somebody great has to be seen coming. Every other room keeps its dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room } from "../types";

/** The kinds of room with a light of their own. */
export const LIT = ["safe", "hall", "court", "sanctuary", "lair", "city"] as const;

/** Whether a room is lit, so whoever is in it can always be seen. */
export function isLitRoom({ world }: Pick<Room, "world">): boolean {
	return world !== undefined && (LIT as ReadonlyArray<string>).includes(world.kind);
}
