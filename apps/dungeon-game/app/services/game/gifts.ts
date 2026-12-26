/**
 * What each god gives whoever chooses them: the weapon a playthrough begins with, and the spells of the
 * ones who teach them. It is one table, so a god's whole gift is read and changed in one place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "./magic/spells";
import type { GodId, HeldItem } from "./types";

import { plainFocus, plainShield, plainWeapon } from "./gear";

/** The gift of a god. A weapon for both hands goes in the right one and leaves the left empty. */
export interface GodGift {
	right: HeldItem | null;
	left: HeldItem | null;
	/** The first spells of the playthrough, in the order of the slots; none from a god who teaches none. */
	spells: ReadonlyArray<SpellId>;
}

/** A piece given for free, which nobody buys, so choosing a god is never worth coins. */
function gift<Piece extends HeldItem>(piece: Piece): Piece {
	return { ...piece, isGift: true };
}

/** Whether a god is one of magic, which the ones whose gift has a spell are. */
export function isOfMagic(god: GodId | null): god is GodId {
	return god !== null && GIFTS[god].spells.length > 0;
}

/** The gift of every god. The ids are the same for all, since a character only ever receives one gift. */
export const GIFTS: Readonly<Record<GodId, GodGift>> = {
	tyr: {
		right: gift(plainWeapon("gift-right", "iron", "long-sword")),
		left: gift(plainShield("gift-left", "wood")),
		spells: [],
	},
	neith: { right: gift(plainWeapon("gift-right", "wood", "bow")), left: null, spells: [] },
	kagutsuchi: {
		right: gift(plainWeapon("gift-right", "iron", "short-sword")),
		left: gift(plainShield("gift-left", "wood")),
		spells: ["fireball"],
	},
	athena: {
		right: gift(plainWeapon("gift-right", "iron", "spear")),
		left: gift(plainShield("gift-left", "wood")),
		spells: [],
	},
	thor: { right: gift(plainWeapon("gift-right", "iron", "hammer")), left: null, spells: [] },
	hermes: {
		right: gift(plainWeapon("gift-right", "iron", "dagger")),
		left: gift(plainWeapon("gift-left", "iron", "dagger")),
		spells: [],
	},
	pollux: { right: gift(plainWeapon("gift-right", "leather", "cestus")), left: null, spells: [] },
	skadi: {
		right: gift(plainWeapon("gift-right", "iron", "dagger")),
		left: null,
		spells: ["shard"],
	},
	illapa: {
		right: gift(plainWeapon("gift-right", "iron", "short-sword")),
		left: null,
		spells: ["spark"],
	},
	hecate: {
		right: gift(plainWeapon("gift-right", "wood", "staff")),
		left: null,
		spells: ["fireball", "spark"],
	},
	shu: { right: gift(plainWeapon("gift-right", "iron", "spear")), left: null, spells: ["gust"] },
	pachamama: {
		right: gift(plainWeapon("gift-right", "wood", "scepter")),
		left: gift(plainShield("gift-left", "wood")),
		spells: ["rock"],
	},
	amaterasu: {
		right: gift(plainWeapon("gift-right", "iron", "short-sword")),
		left: gift(plainShield("gift-left", "wood")),
		spells: ["ray-of-light"],
	},
	morrigan: {
		right: gift(plainWeapon("gift-right", "iron", "dagger")),
		left: null,
		spells: ["venom-dart"],
	},
	hades: {
		right: gift(plainWeapon("gift-right", "wood", "scepter")),
		left: gift(plainFocus("gift-left", "wood", "skull")),
		spells: ["skeleton-warrior"],
	},
	ogun: {
		right: gift(plainWeapon("gift-right", "iron", "heavy-sword")),
		left: null,
		spells: [],
	},
	cernunnos: {
		right: gift(plainWeapon("gift-right", "wood", "scepter")),
		left: gift(plainFocus("gift-left", "wood", "horn")),
		spells: ["wolf"],
	},
	odin: {
		right: gift(plainWeapon("gift-right", "iron", "spear")),
		left: gift(plainFocus("gift-left", "iron", "runestone")),
		spells: ["blast-rune"],
	},
	loki: {
		right: gift(plainWeapon("gift-right", "iron", "dagger")),
		left: gift(plainFocus("gift-left", "iron", "mask")),
		spells: ["decoy"],
	},
	hephaestus: {
		right: gift(plainWeapon("gift-right", "iron", "hammer")),
		left: null,
		spells: ["enchanted-edge"],
	},
};
