/**
 * The Collection, the showcase of the two largest homes for the pieces a character keeps for good. It shares its list
 * with the chest and reads what belongs in it from each item, so moving to one of those homes puts everything in its place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SetId, SetMember } from "./sets/kinds";
import type { Equipment, Item, Rarity } from "./types";

import { COLLECTION } from "./balance";
import { isEquipment } from "./items";
import { piecesOf, setOf, SETS } from "./sets/kinds";

/** The groups of the Collection besides the sets, in the order it shows them. */
export const COLLECTION_GROUPS = ["named", "trophy", "mythic", "legendary"] as const;

/** One of the groups of the Collection besides the sets. */
export type CollectionGroup = (typeof COLLECTION_GROUPS)[number];

/** The ranks whose pieces are kept for good, with a name or without one. */
const KEPT_RANKS: ReadonlySet<Rarity> = new Set<Rarity>(["legendary", "mythic", "trophy", "set"]);

/** Whether an item belongs in the Collection: one of a set, with a name, a trophy, legendary or mythic. */
export function isCollected(item: Item): item is Equipment {
	return isEquipment(item) && (item.unique !== null || KEPT_RANKS.has(item.rarity));
}

/** The place of a piece in its set, with what fills it: nothing while it is somewhere else or still to be found. */
export interface SetPlace {
	piece: SetMember;
	items: Equipment[];
}

/** The Collection in the order it is shown. */
export interface Collection {
	sets: { set: SetId; places: SetPlace[] }[];
	groups: { group: CollectionGroup; items: Equipment[] }[];
}

/** The group of a piece that is of no set. A trophy has a name too, and goes with the trophies. */
function groupOf({ rarity, unique }: Equipment): CollectionGroup {
	if (rarity === "trophy") return "trophy";
	if (unique !== null) return "named";
	return rarity === "mythic" ? "mythic" : "legendary";
}

/**
 * Sorts what a chest holds of the Collection, each piece in one place only. It has the sets with a piece here and
 * the `begun` ones, whole with their empty places, and only the groups with something in them.
 */
export function collectionOf(
	items: ReadonlyArray<Item>,
	begun: ReadonlyArray<SetId> = [],
): Collection {
	let kept = items.filter(isCollected);
	let here = new Set(kept.map(({ unique }) => setOf(unique)));
	let lone = kept.filter(({ unique }) => setOf(unique) === null);
	return {
		sets: SETS.filter((set) => here.has(set) || begun.includes(set)).map((set) => ({
			set,
			places: piecesOf(set).map((piece) => ({
				piece,
				items: kept.filter(({ unique }) => unique === piece),
			})),
		})),
		groups: COLLECTION_GROUPS.map((group) => ({
			group,
			items: lone.filter((item) => groupOf(item) === group),
		})).filter((one) => one.items.length > 0),
	};
}

/** How full the showcase looks, from 0 for an empty one up to the last step of {@link COLLECTION}. */
export function collectionFullness(items: ReadonlyArray<Item>): number {
	let count = items.filter(isCollected).length;
	return COLLECTION.steps.filter((least) => count >= least).length;
}
