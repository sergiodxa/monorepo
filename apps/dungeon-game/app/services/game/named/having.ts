/**
 * The pieces with a name a playthrough already has, wherever they are: each comes out once, so luck looks here
 * before it makes another. One that was sold or is gone for good can come out again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Item, Progress, Room, UniqueId } from "../types";

import { isEquipment } from "../items";

/**
 * Every item that is still the character's or could be again: what they wear and keep, what fell with them,
 * what others found or hold for them, and what lies in the rooms of this trip.
 */
function itemsWithin(progress: Progress, rooms: ReadonlyArray<Room>): (Item | null | undefined)[] {
	let { bag, bags, chest, gear, market, rivals, world } = progress;
	return [
		...Object.values(gear),
		...bag.items,
		...chest.items,
		...bags.flatMap(({ items }) => items),
		...market.found,
		...market.lost.map(({ kept }) => kept),
		...rivals.waiting.flatMap(({ holds }) => holds.items),
		world.grave?.item,
		...rooms.flatMap(({ fixtures }) => fixtures.map(({ item }) => item)),
		...rooms.flatMap(({ foes }) => foes.map(({ risen }) => risen?.item)),
	];
}

/** The names a playthrough has now, with the floors its trip has walked. */
export function namesHad(
	progress: Progress,
	rooms: ReadonlyArray<Room> = [],
): ReadonlySet<UniqueId> {
	let names = new Set<UniqueId>();
	for (let item of itemsWithin(progress, rooms)) {
		if (item == null || !isEquipment(item) || item.unique === null) continue;
		names.add(item.unique);
	}
	return names;
}

/** The names the character has at hand: worn, in the bag or in the chest at home. */
export function namesKept({ bag, chest, gear }: Progress): ReadonlySet<UniqueId> {
	let items = [...Object.values(gear), ...bag.items, ...chest.items];
	return new Set(
		items.flatMap((item) =>
			item !== null && isEquipment(item) && item.unique !== null ? [item.unique] : [],
		),
	);
}

/** What a piece found in a game takes into account: the names it has at the moment luck asks. */
export function takenIn(game: Game): () => ReadonlySet<UniqueId> {
	return () => namesHad(game.progress, game.roomsWalked);
}
