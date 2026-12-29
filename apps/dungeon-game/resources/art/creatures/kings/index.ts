/**
 * The drawing of every king and queen, with the height of its head and the pose of its call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KingSpecies } from "~/app/services/game/kings/kinds";
import type { FoeSpecies } from "~/app/services/game/types";

import { isKing } from "~/app/services/game/kings/kinds";
import { isLord } from "~/app/services/game/lords/kinds";

import type { StyleCreature } from "../../styles/look";

import { styleCreatureOf } from "../../styles/creatures";
import { LORD_CREATURES } from "../lords/index";

import { GOBLIN_KING } from "./goblin-king";
import { HARPY_QUEEN } from "./harpy-queen";
import { IMP_KING } from "./imp-king";
import { LAMIA_QUEEN } from "./lamia-queen";
import { LICH } from "./lich";
import { LIZARDMAN_KING } from "./lizardman-king";
import { ONI_KING } from "./oni-king";
import { ORC_KING } from "./orc-king";
import { RAT_KING } from "./rat-king";
import { SLIME_KING } from "./slime-king";
import { TOAD_KING } from "./toad-king";
import { TRITON_KING } from "./triton-king";
import { WASP_QUEEN } from "./wasp-queen";
import { WIGHT_KING } from "./wight-king";

/** How each one looks. */
export const KING_CREATURES: Readonly<Record<KingSpecies, StyleCreature>> = {
	"goblin-king": GOBLIN_KING,
	lich: LICH,
	"rat-king": RAT_KING,
	"slime-king": SLIME_KING,
	"wasp-queen": WASP_QUEEN,
	"toad-king": TOAD_KING,
	"triton-king": TRITON_KING,
	"orc-king": ORC_KING,
	"imp-king": IMP_KING,
	"wight-king": WIGHT_KING,
	"harpy-queen": HARPY_QUEEN,
	"lamia-queen": LAMIA_QUEEN,
	"lizardman-king": LIZARDMAN_KING,
	"oni-king": ONI_KING,
};

/** How a king, a lord of an element or a monster of a style looks, or null for any other species. */
export function lookOf(species: FoeSpecies): StyleCreature | null {
	if (isLord(species)) return LORD_CREATURES[species];
	return isKing(species) ? KING_CREATURES[species] : styleCreatureOf(species);
}

/** One part of every king, by species. */
export function eachKingLook<Part>(pick: (king: StyleCreature) => Part): Record<KingSpecies, Part> {
	let entries = Object.entries(KING_CREATURES).map(([name, king]) => [name, pick(king)]);
	return Object.fromEntries(entries) as Record<KingSpecies, Part>;
}
