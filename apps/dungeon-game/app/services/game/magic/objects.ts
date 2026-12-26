/**
 * The objects made for one branch of magic: which of them are in the world, and what the one in the hands
 * gives to a spell. A branch names its object, so an object does nothing and is nowhere until one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FocusKind } from "../types";

import { FOCUS } from "../balance";
import { isBranchObject } from "../items";
import { FOCUS_KINDS } from "../types";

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
 * What multiplies the life and the power of whoever a spell calls. A branch whose object is for its allies
 * answers to that object alone, and all the others to the skull.
 */
export function alliesOf({ allies, own }: MagicStats, spell: SpellId): MagicStats["allies"] {
	let { object } = branchOf(spell);
	if (object === undefined || FOCUS.kinds[object].own?.allies === undefined) return allies;
	let share = own?.object === object ? 1 + own.allies : 1;
	return { life: share, power: share };
}
