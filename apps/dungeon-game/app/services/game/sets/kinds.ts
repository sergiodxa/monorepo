/**
 * The sets of equipment by name, with the place each of their pieces goes in, in a file apart so the list of
 * pieces with a name can begin with nothing else loaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NamedDragon } from "../foes/named-dragons";
import type { KingSpecies } from "../kings/kinds";
import type { HeadSpecies } from "../tiamat/kinds";
import type { GodId } from "../types";

import { NAMED_DRAGONS } from "../foes/named-dragons";
import { KINGS } from "../kings/kinds";
import { isHead } from "../tiamat/kinds";

/** The place of a piece in its set. Only the set of Tiamat has one for the hand. */
export type SetPart = "head" | "body" | "feet" | "jewel" | "hand";

/** The place of the piece each head of Tiamat keeps. */
const KEPT_BY: Readonly<Record<HeadSpecies, SetPart>> = {
	"tiamat-white": "head",
	"tiamat-red": "body",
	"tiamat-green": "feet",
	"tiamat-blue": "jewel",
	"tiamat-black": "hand",
};

/** The set of the queen of dragons, the only one with a weapon. */
export const QUEEN_SET = "tiamat";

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

/** What the jewel of each god is, in the order of the gods. */
const GOD_JEWELS: Readonly<Record<GodId, "ring" | "amulet">> = {
	tyr: "ring",
	neith: "amulet",
	kagutsuchi: "amulet",
	athena: "amulet",
	thor: "amulet",
	hermes: "amulet",
	pollux: "ring",
	skadi: "amulet",
	illapa: "amulet",
	hecate: "amulet",
	shu: "ring",
	pachamama: "amulet",
	amaterasu: "amulet",
	morrigan: "ring",
	hades: "amulet",
	ogun: "ring",
	cernunnos: "ring",
	odin: "amulet",
	loki: "ring",
	hephaestus: "ring",
	poseidon: "amulet",
};

/** One of the sets, which goes by the name of whoever it belongs to. */
export type SetId = KingSpecies | DragonSet | GodId | typeof QUEEN_SET;

/** A dragon with a set: the ones that guard the stairs of the Abyss. */
export type DragonSet = NamedDragon | "fafnir";

/** The helm of Fafnir, which has a power by itself and is the head of the set of its dragon too. */
const OLD_HELM = "fafnir";

/** The name of a piece that was made for its set. */
export type SetPieceId =
	| `${KingSpecies}-${"head" | "jewel"}`
	| `${NamedDragon}-head`
	| `${DragonSet}-${"body" | "feet"}`
	| `${GodId}-${Exclude<SetPart, "hand">}`
	| `${typeof QUEEN_SET}-${SetPart}`;

/** The name of anything a set is made of. */
export type SetMember = SetPieceId | typeof OLD_HELM;

/** The dragons with a set. */
export const DRAGON_SETS: ReadonlyArray<DragonSet> = [...NAMED_DRAGONS, "fafnir"];

/** The gods, every one with a set. */
export const GOD_SETS = Object.keys(GOD_JEWELS) as unknown as ReadonlyArray<GodId>;

/** Every set, in the order the menus and the wiki show them, a new one always at the end of its group. */
export const SETS: ReadonlyArray<SetId> = [...KINGS, ...DRAGON_SETS, ...GOD_SETS, QUEEN_SET];

/** Whether a set belongs to a dragon. */
export function isDragonSet(set: string): set is DragonSet {
	return (DRAGON_SETS as ReadonlyArray<string>).includes(set);
}

/** Whether a set belongs to a god. */
export function isGodSet(set: string): set is GodId {
	return set in GOD_JEWELS;
}

/** Whether somebody has a set of their own. */
export function isSetId(name: string): name is SetId {
	return (SETS as ReadonlyArray<string>).includes(name);
}

/** The places a set fills, from the head down. */
export function partsOf(set: SetId): ReadonlyArray<SetPart> {
	if (set === QUEEN_SET) return ["head", "body", "feet", "jewel", "hand"];
	if (isGodSet(set)) return ["head", "body", "feet", "jewel"];
	return isDragonSet(set) ? ["head", "body", "feet"] : ["head", "jewel"];
}

/** The piece of a set that goes in one of its places. */
export function pieceIn(set: SetId, part: SetPart): SetMember {
	if (set === "fafnir" && part === "head") return OLD_HELM;
	return `${set}-${part}` as SetPieceId;
}

/** Every piece of a set, from the head down. */
export function piecesOf(set: SetId): SetMember[] {
	return partsOf(set).map((part) => pieceIn(set, part));
}

/** The pieces made for a set, whichever it is. */
export const SET_PIECES: ReadonlyArray<SetPieceId> = SETS.flatMap(piecesOf).filter(
	(piece) => piece !== OLD_HELM,
);

/** What the jewel of a set is worn as. */
export function jewelOf(set: SetId): "ring" | "amulet" {
	if (set === QUEEN_SET) return "amulet";
	if (isGodSet(set)) return GOD_JEWELS[set];
	return isDragonSet(set) ? "ring" : KING_JEWELS[set];
}

/** The set each piece belongs to. */
const SET_OF: ReadonlyMap<string, SetId> = new Map(
	SETS.flatMap((set) => piecesOf(set).map((piece) => [piece, set] as const)),
);

/** The set a piece belongs to, or null for one that stands alone. */
export function setOf(unique: string | null | undefined): SetId | null {
	return unique == null ? null : (SET_OF.get(unique) ?? null);
}

/** The pieces a kind of foe leaves: all of its set, the one a head of Tiamat keeps, or none. */
export function piecesLeftBy(species: string): SetMember[] {
	if (isHead(species)) return [pieceIn(QUEEN_SET, KEPT_BY[species])];
	return isSetId(species) ? piecesOf(species) : [];
}
