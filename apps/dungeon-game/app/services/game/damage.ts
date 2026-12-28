/**
 * What kind of damage a hit does: three kinds come from weapons and the rest from magic. Every hit that reaches
 * a foe carries one, so the foe can be weak to it, resist it or be out of its reach.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Branch } from "./magic/branch";
import type { SpellId } from "./magic/spells";
import type { WeaponKind } from "./types";

import { calledBy } from "./allies/kinds/index";
import { BRANCHES } from "./magic/branches/index";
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
	"water",
	"energy",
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
	trident: "pierce",
	sling: "blunt",
	chakram: "slash",
	fists: "blunt",
};

/** Whether a spell does the damage of the weapon in the hands, whichever it is. */
export function followsWeapon(spell: SpellId): boolean {
	let { damage, element } = SPELLBOOK[spell];
	let branch: Branch = BRANCHES[element];
	return branch.isWielded === true && damage === undefined && calledBy(spell) === null;
}

/** The type of damage a spell does: its own, or its branch's; what an ally it calls does is up to the ally. */
export function damageOfSpell(spell: SpellId): DamageType {
	let { damage, element } = SPELLBOOK[spell];
	return damage ?? BRANCHES[element].damage;
}
