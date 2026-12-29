/**
 * How much of the dark a room of the dungeon keeps. The places where people live are lit whatever the
 * character can see: a safe zone whole, as the town by day, and a floor city with a softer shadow far from
 * its lamps. A hall has torches, so a crowd is seen coming. Everywhere else the dark is whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

/** The share of the dark that is left in each place with a light of its own. */
const GLOOMS: Readonly<Partial<Record<RoomWorld["kind"], number>>> = {
	safe: 0,
	hall: 0.4,
	court: 0.4,
	sanctuary: 0.4,
	city: 0.36,
};

/** The share of the dark a room keeps, from 0 when all of it can be seen to 1. */
export function gloomOf({ world }: Pick<Room, "world">): number {
	return world === undefined ? 1 : (GLOOMS[world.kind] ?? 1);
}
