/**
 * The objects made for one branch of magic: which of them are in the world, and what the one in the hands
 * gives to a spell. A branch names its object, so an object does nothing and is nowhere until one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { FocusKind, UniqueId } from "../types";

import { FOCUS } from "../balance";
import { isBranchObject, UNIQUE_PIECES } from "../items";
import { FOCUS_KINDS, UNIQUES } from "../types";

import type { Branch } from "./branch";
import type { MagicStats } from "./progress";
import type { SpellId } from "./spells";

import { BRANCHES } from "./branches/index";
import { SPELLBOOK } from "./spells";

/** The branch of a spell. */
function branchOf(spell: SpellId): Branch {
	return BRANCHES[SPELLBOOK[spell].element];
}

/** The objects for spells that can be found, sold and made: those for all of them, and those of a branch. */
export function objectsInUse(): FocusKind[] {
	let named = Object.values<Branch>(BRANCHES).map(({ object }) => object);
	return FOCUS_KINDS.filter((kind) => !isBranchObject(kind) || named.includes(kind));
}

/** The pieces with a name there are: all of them but those whose object no branch names yet. */
export function namesInUse(): UniqueId[] {
	let objects = objectsInUse();
	return UNIQUES.filter((name) => {
		let piece = UNIQUE_PIECES[name];
		return piece.type !== "focus" || objects.includes(piece.focus);
	});
}

/**
 * What the object in the hands does for a spell of its own branch: what it multiplies its power and its
 * time by, and how many more of what it sets can wait. A spell of another branch stays as it was.
 */
export function ownOf(
	{ own }: MagicStats,
	spell: SpellId,
): Record<"lasts" | "power" | "waits", number> {
	if (!own || branchOf(spell).object !== own.object) return { lasts: 1, power: 1, waits: 0 };
	return { lasts: 1 + own.lasts, power: 1 + own.power, waits: own.waits };
}

/**
 * What multiplies the life and the power of whoever a spell calls. A branch whose object is for its allies, or
 * makes what it leaves last longer, answers to that object alone, one whose strength is the weapon's to none,
 * and all the others to the skull.
 */
export function alliesOf({ allies, own }: MagicStats, spell: SpellId): MagicStats["allies"] {
	let { isWielded = false, object } = branchOf(spell);
	if (isWielded) return { life: 1, power: 1 };
	let made = object === undefined ? undefined : FOCUS.kinds[object].own;
	if (made?.allies === undefined && made?.lasts === undefined) return allies;
	if (!own || own.object !== object) return { life: 1, power: 1 };
	return { life: 1 + own.allies + own.lasts, power: 1 + own.allies + own.power };
}

/**
 * What the power of a spell is multiplied by before anything else: the magic of whoever casts it, or the
 * weapon in their hands for a branch that works with it.
 */
export function mightOf({ arms, power }: MagicStats, spell: SpellId): number {
	let { fists = 1, isWielded } = branchOf(spell);
	if (isWielded !== true || arms === undefined) return power;
	return arms.power * (arms.isFists === true ? fists : 1);
}

/** The type of damage a spell takes from the weapon in the hands, or null for one with its own. */
export function wieldedDamage({ arms }: MagicStats, spell: SpellId): DamageType | null {
	let isOwn = SPELLBOOK[spell].damage !== undefined;
	return branchOf(spell).isWielded === true && !isOwn ? (arms?.damage ?? null) : null;
}
