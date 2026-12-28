/**
 * The belt: how many of each thing it carries, which one the item button uses, and what comes next when
 * the player changes it. Everybody who shows, sells or uses something of the belt reads it from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Belt, BeltItem, PotionKind } from "./types";

/** What fits on the belt, in the order the button that changes it follows. */
export const BELT_ITEMS = [
	"potion",
	"mana",
	"stamina",
	"stone",
] as const satisfies ReadonlyArray<BeltItem>;

/** Where the belt counts each item. */
export const SLOT_OF = {
	potion: "potions",
	mana: "mana",
	stamina: "stamina",
	stone: "stones",
} as const satisfies Record<BeltItem, Exclude<keyof Belt, "selected">>;

/** How many of an item are on the belt. */
export function countOf(belt: Belt, item: BeltItem): number {
	return belt[SLOT_OF[item]];
}

/** The next item the belt carries after the chosen one, or the chosen one when it carries nothing else. */
export function nextItem(belt: Belt): BeltItem {
	let from = BELT_ITEMS.indexOf(belt.selected);
	let after = [...BELT_ITEMS.slice(from + 1), ...BELT_ITEMS.slice(0, from)];
	return after.find((item) => countOf(belt, item) > 0) ?? belt.selected;
}

/** Takes one of an item off the belt, which goes back to the healing potion when the chosen one runs out. */
export function spendItem(belt: Belt, item: BeltItem): void {
	belt[SLOT_OF[item]]--;
	if (belt.selected === item && countOf(belt, item) <= 0) belt.selected = "potion";
}

/** Whether an item is one the character drinks. */
export function isPotion(item: BeltItem): item is PotionKind {
	return item !== "stone";
}
