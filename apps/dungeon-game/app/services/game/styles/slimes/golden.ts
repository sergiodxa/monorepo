/**
 * Puts the golden slimes on the floors: one now and then, on a day of its own, beside whoever already waits in a room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Progress, Room } from "../../types";

import { createFoe } from "../../foes/create";
import { hasBoss, isCity, isThreshold } from "../../world/strata";
import { hasRoomFor, spotsIn } from "../wild/false-chest";

/** The first floor with a golden slime, and the chance of each floor each day. */
export const GOLDEN = { from: 2, chance: 0.05 } as const;

/**
 * Puts a golden slime on a floor, on some days. It comes after everybody else and has a stream of chance of its own,
 * so the rest of the floor is the one it would be without it.
 */
export function placeGolden(
	seed: number,
	{ day }: Pick<Progress, "day">,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): void {
	if (floor < GOLDEN.from || isCity(floor) || hasBoss(floor) || isThreshold(floor)) return;
	let random = createRandom(seed).derive(`golden-${floor}-${day}`);
	if (!random.bool(GOLDEN.chance)) return;
	let places = rooms.filter(hasRoomFor);
	if (places.length === 0) return;
	let room = random.pick(places);
	let id = room.foes.reduce((most, foe) => Math.max(most, foe.id), 0) + 1;
	room.foes.push(createFoe(id, "golden-slime", random.pick(spotsIn(room)), { floor }));
}
