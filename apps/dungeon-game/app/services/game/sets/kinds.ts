/**
 * The sets of equipment by name, with the place each of their pieces goes in, in a file apart so the list of
 * pieces with a name can begin with nothing else loaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KingSpecies } from "../kings/kinds";

import { KINGS } from "../kings/kinds";

/** The place of a piece in its set. */
export type SetPart = "head" | "body" | "feet" | "jewel";

/** What the jewel of each king is. */
const KING_JEWELS: Readonly<Record<KingSpecies, "ring" | "amulet">> = {
	"goblin-king": "ring",
	lich: "amulet",
	"rat-king": "ring",
	"slime-king": "ring",
	"wasp-queen": "amulet",
	"toad-king": "ring",
	"triton-king": "ring",
	"orc-king": "amulet",
	"imp-king": "ring",
	"wight-king": "amulet",
	"harpy-queen": "amulet",
	"lamia-queen": "ring",
	"lizardman-king": "amulet",
	"oni-king": "amulet",
};

/** One of the sets, which goes by the name of whoever it belongs to. */
export type SetId = KingSpecies;

/** The name of a piece of a set. */
export type SetPieceId = `${KingSpecies}-${"head" | "jewel"}`;

/** Every set, in the order the menus and the wiki show them, a new one always at the end of its group. */
export const SETS: ReadonlyArray<SetId> = KINGS;

/** The places a set fills, from the head down. */
export function partsOf(_set: SetId): ReadonlyArray<SetPart> {
	return ["head", "jewel"];
}

/** The piece of a set that goes in one of its places. */
export function pieceIn(set: SetId, part: SetPart): SetPieceId {
	return `${set}-${part}` as SetPieceId;
}

/** Every piece of a set, from the head down. */
export function piecesOf(set: SetId): SetPieceId[] {
	return partsOf(set).map((part) => pieceIn(set, part));
}

/** The pieces of every set. */
export const SET_PIECES: ReadonlyArray<SetPieceId> = SETS.flatMap(piecesOf);

/** What the jewel of a set is worn as. */
export function jewelOf(set: SetId): "ring" | "amulet" {
	return KING_JEWELS[set];
}

/** The set each piece belongs to. */
const SET_OF: ReadonlyMap<string, SetId> = new Map(
	SETS.flatMap((set) => piecesOf(set).map((piece) => [piece, set] as const)),
);

/** The set a piece belongs to, or null for one that stands alone. */
export function setOf(unique: string | null | undefined): SetId | null {
	return unique == null ? null : (SET_OF.get(unique) ?? null);
}
