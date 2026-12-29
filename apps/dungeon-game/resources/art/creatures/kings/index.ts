/**
 * The drawing of every king and queen, with the height of its head and the pose of its call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KingSpecies } from "~/app/services/game/kings/kinds";

import type { StyleCreature } from "../../styles/look";

import { GOBLIN_KING } from "./goblin-king";
import { LICH } from "./lich";
import { RAT_KING } from "./rat-king";
import { SLIME_KING } from "./slime-king";

/** How each one looks. */
export const KING_CREATURES: Readonly<Record<KingSpecies, StyleCreature>> = {
	"goblin-king": GOBLIN_KING,
	lich: LICH,
	"rat-king": RAT_KING,
	"slime-king": SLIME_KING,
};

/** One part of every king, by species. */
export function eachKingLook<Part>(pick: (king: StyleCreature) => Part): Record<KingSpecies, Part> {
	let entries = Object.entries(KING_CREATURES).map(([name, king]) => [name, pick(king)]);
	return Object.fromEntries(entries) as Record<KingSpecies, Part>;
}
