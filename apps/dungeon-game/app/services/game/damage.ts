/**
 * What kind of damage a hit does: three kinds come from weapons and seven from magic. Every hit that reaches
 * a foe carries one, so the foe can be weak to it, resist it or be out of its reach.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellElement, SpellId } from "./magic/spells";
import type { WeaponKind } from "./types";

import { SPELLBOOK } from "./magic/spells";

/** The types of damage that come from weapons. */
export const WEAPON_DAMAGE_TYPES = ["slash", "pierce", "blunt"] as const;

/** The types of damage that come from magic, the only ones a boss can be immune to. */
export const MAGIC_DAMAGE_TYPES = [
	"fire",
	"ice",
	"lightning",
	"wind",
	"earth",
	"light",
	"darkness",
] as const;

/** Every type of damage, in the order the menus show them. */
export const DAMAGE_TYPES = [...WEAPON_DAMAGE_TYPES, ...MAGIC_DAMAGE_TYPES] as const;

/** A type of damage. */
export type DamageType = (typeof DAMAGE_TYPES)[number];

/** A type of damage only magic does. */
export type MagicDamageType = (typeof MAGIC_DAMAGE_TYPES)[number];

/** The type of damage each kind of weapon does, and bare fists. */
export const WEAPON_DAMAGE: Readonly<Record<WeaponKind | "fists", DamageType>> = {
	dagger: "pierce",
	"short-sword": "slash",
	"long-sword": "slash",
	"heavy-sword": "slash",
	hammer: "blunt",
	spear: "pierce",
	bow: "pierce",
	cestus: "blunt",
	staff: "blunt",
	scepter: "blunt",
	fists: "blunt",
};

/** The branches of magic, each with the type of damage its spells do. */
const BRANCH_DAMAGE: Readonly<
	Record<SpellElement | MagicDamageType | "necromancy", MagicDamageType>
> = {
	fire: "fire",
	ice: "ice",
	lightning: "lightning",
	wind: "wind",
	earth: "earth",
	light: "light",
	darkness: "darkness",
	necromancy: "darkness",
};

/** The type of damage a spell does; what an ally it calls does is up to the ally. */
export function damageOfSpell(spell: SpellId): MagicDamageType {
	return BRANCH_DAMAGE[SPELLBOOK[spell].element];
}
