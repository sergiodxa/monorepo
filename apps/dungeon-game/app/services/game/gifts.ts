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

/** Whether a god is one of magic, which the ones whose gift has a spell are. */
export function isOfMagic(god: GodId | null): god is GodId {
	return god !== null && GIFTS[god].spells.length > 0;
}

/**
 * The gift of every god. The ids are the same for all, since a character only ever receives one gift, which
 * is why it sells as any other piece.
 */
export const GIFTS: Readonly<Record<GodId, GodGift>> = {
	tyr: {
		right: plainWeapon("gift-right", "iron", "long-sword"),
		left: plainShield("gift-left", "wood"),
		spells: [],
	},
	neith: { right: plainWeapon("gift-right", "wood", "bow"), left: null, spells: [] },
	kagutsuchi: {
		right: plainWeapon("gift-right", "iron", "short-sword"),
		left: plainShield("gift-left", "wood"),
		spells: ["fireball"],
	},
	athena: {
		right: plainWeapon("gift-right", "iron", "spear"),
		left: plainShield("gift-left", "wood"),
		spells: [],
	},
	thor: { right: plainWeapon("gift-right", "iron", "hammer"), left: null, spells: [] },
	hermes: {
		right: plainWeapon("gift-right", "iron", "dagger"),
		left: plainWeapon("gift-left", "iron", "dagger"),
		spells: [],
	},
	pollux: { right: plainWeapon("gift-right", "leather", "cestus"), left: null, spells: [] },
	skadi: {
		right: plainWeapon("gift-right", "iron", "dagger"),
		left: null,
		spells: ["shard"],
	},
	illapa: {
		right: plainWeapon("gift-right", "iron", "short-sword"),
		left: null,
		spells: ["spark"],
	},
	hecate: {
		right: plainWeapon("gift-right", "wood", "staff"),
		left: null,
		spells: ["fireball", "spark"],
	},
	shu: { right: plainWeapon("gift-right", "iron", "spear"), left: null, spells: ["gust"] },
	pachamama: {
		right: plainWeapon("gift-right", "wood", "scepter"),
		left: plainShield("gift-left", "wood"),
		spells: ["rock"],
	},
	amaterasu: {
		right: plainWeapon("gift-right", "iron", "short-sword"),
		left: plainShield("gift-left", "wood"),
		spells: ["ray-of-light"],
	},
	morrigan: {
		right: plainWeapon("gift-right", "iron", "dagger"),
		left: null,
		spells: ["venom-dart"],
	},
	hades: {
		right: plainWeapon("gift-right", "wood", "scepter"),
		left: plainFocus("gift-left", "wood", "skull"),
		spells: ["skeleton-warrior"],
	},
	ogun: {
		right: plainWeapon("gift-right", "iron", "heavy-sword"),
		left: null,
		spells: [],
	},
	cernunnos: {
		right: plainWeapon("gift-right", "wood", "scepter"),
		left: plainFocus("gift-left", "wood", "horn"),
		spells: ["wolf"],
	},
	odin: {
		right: plainWeapon("gift-right", "iron", "spear"),
		left: plainFocus("gift-left", "iron", "runestone"),
		spells: ["blast-rune"],
	},
	loki: {
		right: plainWeapon("gift-right", "iron", "dagger"),
		left: plainFocus("gift-left", "iron", "mask"),
		spells: ["decoy"],
	},
	hephaestus: {
		right: plainWeapon("gift-right", "iron", "hammer"),
		left: null,
		spells: ["enchanted-edge"],
	},
};
