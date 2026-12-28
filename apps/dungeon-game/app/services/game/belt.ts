/**
 * The belt: what it carries, the places its potions share, which item the button uses, and what comes next
 * when the player changes it. Everybody who shows, sells or uses something of the belt reads it from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GrowthEffects } from "./growth/effects";
import type { Belt, BeltItem, PotionKind } from "./types";

import { BELT } from "./balance";

/** What fits on the belt, in the order the button that changes it follows. */
export const BELT_ITEMS = [
	"potion",
	"mana",
	"stamina",
	"stone",
] as const satisfies ReadonlyArray<BeltItem>;

/** Every potion, in the order of the belt. */
export const POTION_KINDS = BELT_ITEMS.filter(isPotion);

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

/** The places the belt has for potions of any kind, with what the character's skills add. */
export function placesOf({ beltPotions }: Pick<GrowthEffects, "beltPotions">): number {
	return BELT.potions + beltPotions;
}

/** The places of a belt one by one: the potions it carries, in their order, and then null for each free one. */
export function slotsOf(belt: Belt, places: number): Array<PotionKind | null> {
	let carried = POTION_KINDS.flatMap((kind) =>
		Array.from({ length: countOf(belt, kind) }, () => kind),
	);
	let free = Math.max(0, places - carried.length);
	return [...carried, ...Array.from({ length: free }, () => null)];
}

/** Puts something on the belt, and chooses it when the belt has none left of what was chosen. */
export function addItem(belt: Belt, item: PotionKind, count = 1): void {
	belt[SLOT_OF[item]] += count;
	if (countOf(belt, belt.selected) <= 0) belt.selected = item;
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
