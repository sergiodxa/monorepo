/**
 * What each god gives whoever chooses them: the weapon a playthrough begins with, and a spell to go with it.
 * It is one table, so a god's whole gift is read and changed in one place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellElement, SpellId } from "./magic/spells";
import type { GodId, HeldItem, WeaponKind } from "./types";

import { plainFocus, plainShield, plainWeapon } from "./gear";

/** The gift of a god. A weapon for both hands goes in the right one and leaves the left empty. */
export interface GodGift {
	right: HeldItem | null;
	left: HeldItem | null;
	/** The first spells of the playthrough, in the order of the slots: one of the branch of the god comes first. */
	spells: ReadonlyArray<SpellId>;
}

/**
 * The branch of magic of every god: the first spell they teach is of it, and half of the grimoires their
 * followers find in chests. A branch belongs to one god.
 */
export const GOD_BRANCHES: Readonly<Record<GodId, SpellElement>> = {
	tyr: "war",
	neith: "threads",
	kagutsuchi: "fire",
	athena: "protection",
	thor: "lightning",
	hermes: "portals",
	pollux: "body",
	skadi: "ice",
	illapa: "sound",
	hecate: "energy",
	shu: "wind",
	pachamama: "earth",
	amaterasu: "light",
	morrigan: "darkness",
	hades: "necromancy",
	ogun: "metal",
	cernunnos: "nature",
	odin: "runes",
	loki: "illusion",
	hephaestus: "forge",
	poseidon: "water",
};

/** The gods of magic, whose followers find more grimoires. The others teach a spell only to help with a weapon. */
const GODS_OF_MAGIC: ReadonlySet<GodId | null> = new Set<GodId>([
	"kagutsuchi",
	"skadi",
	"illapa",
	"hecate",
	"shu",
	"pachamama",
	"amaterasu",
	"morrigan",
	"hades",
	"cernunnos",
	"odin",
	"loki",
	"hephaestus",
	"poseidon",
]);

/** Whether a god is one of magic. */
export function isOfMagic(god: GodId | null): god is GodId {
	return GODS_OF_MAGIC.has(god);
}

/**
 * The gift of every god. The ids are the same for all, since a character only ever receives one gift, which
 * is why it sells as any other piece.
 */
export const GIFTS: Readonly<Record<GodId, GodGift>> = {
	tyr: {
		right: plainWeapon("gift-right", "iron", "long-sword"),
		left: plainShield("gift-left", "wood"),
		spells: ["battle-cry"],
	},
	neith: { right: plainWeapon("gift-right", "wood", "bow"), left: null, spells: ["needle"] },
	kagutsuchi: {
		right: plainWeapon("gift-right", "iron", "short-sword"),
		left: plainShield("gift-left", "wood"),
		spells: ["fireball"],
	},
	athena: {
		right: plainWeapon("gift-right", "iron", "spear"),
		left: plainShield("gift-left", "wood"),
		spells: ["barrier"],
	},
	thor: { right: plainWeapon("gift-right", "iron", "hammer"), left: null, spells: ["spark"] },
	hermes: {
		right: plainWeapon("gift-right", "iron", "dagger"),
		left: plainWeapon("gift-left", "iron", "dagger"),
		spells: ["blink"],
	},
	pollux: {
		right: plainWeapon("gift-right", "leather", "cestus"),
		left: null,
		spells: ["far-fist"],
	},
	skadi: { right: plainWeapon("gift-right", "wood", "bow"), left: null, spells: ["shard"] },
	illapa: {
		right: plainWeapon("gift-right", "leather", "sling"),
		left: null,
		spells: ["echo-wave"],
	},
	hecate: {
		right: plainWeapon("gift-right", "wood", "staff"),
		left: null,
		spells: ["energy-orb", "fireball"],
	},
	shu: { right: plainWeapon("gift-right", "iron", "chakram"), left: null, spells: ["gust"] },
	pachamama: {
		right: plainWeapon("gift-right", "wood", "scepter"),
		left: plainShield("gift-left", "wood"),
		spells: ["rock"],
	},
	amaterasu: {
		right: plainWeapon("gift-right", "iron", "chakram"),
		left: null,
		spells: ["ray-of-light"],
	},
	morrigan: {
		right: plainWeapon("gift-right", "iron", "short-sword"),
		left: null,
		spells: ["venom-dart"],
	},
	hades: {
		right: plainWeapon("gift-right", "iron", "trident"),
		left: plainFocus("gift-left", "wood", "skull"),
		spells: ["skeleton-warrior"],
	},
	ogun: {
		right: plainWeapon("gift-right", "iron", "heavy-sword"),
		left: null,
		spells: ["nail"],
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
	poseidon: {
		right: plainWeapon("gift-right", "iron", "trident"),
		left: null,
		spells: ["water-jet"],
	},
};

/** The kind of the weapon a god gives, or a long sword without a god. */
export function weaponOfGod(god: GodId | null): WeaponKind {
	let given = god === null ? null : GIFTS[god].right;
	return given?.type === "weapon" ? given.weapon : "long-sword";
}
