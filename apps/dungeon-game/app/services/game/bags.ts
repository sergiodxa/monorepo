/**
 * The bags left where the character fell, and what other adventurers do to them: each day they take
 * crystals first, coins next and items at the end, fewer the deeper the floor, and sell some in town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { DroppedBag, Equipment, Item, Progress } from "./types";

import { BAG_LOSS } from "./balance";
import { isEquipment } from "./items";

/** Whether nothing is left in a bag, so there is no reason to go back for it. */
export function isEmpty({ coins, count, crystals, items }: DroppedBag): boolean {
	return coins <= 0 && (count <= 0 || crystals <= 0) && items.length === 0;
}

/** The share of a bag still there after a day on its floor. */
export function keptOn(floor: number): number {
	let { deeper, kept, most } = BAG_LOSS;
	return Math.min(most, kept + (Math.max(1, floor) - 1) * deeper);
}

/** What is left of an amount after a day, which always loses at least the smallest take. */
function left(amount: number, kept: number, least: number): number {
	return Math.max(0, Math.min(Math.floor(amount * kept), amount - least));
}

/** Splits some crystals off a pile, taking the same share of its value. */
export function splitCrystals(
	{ count, crystals }: { count: number; crystals: number },
	some: number,
): { count: number; crystals: number } {
	if (some >= count) return { count, crystals };
	return { count: some, crystals: Math.round((crystals * some) / count) };
}

/** Passes a day over one bag, and answers what is left in it and which items are gone. */
function rob(bag: DroppedBag, seed: string): { bag: DroppedBag; taken: Item[] } {
	let kept = keptOn(bag.floor);
	let { least } = BAG_LOSS;
	if (bag.crystals > 0) {
		let crystals = left(bag.crystals, kept, least.crystals);
		let count = Math.min(crystals, Math.ceil((bag.count * crystals) / bag.crystals));
		return { bag: { ...bag, crystals, count }, taken: [] };
	}
	if (bag.coins > 0)
		return { bag: { ...bag, coins: left(bag.coins, kept, least.coins) }, taken: [] };
	let items = createRandom(seed).shuffle(bag.items);
	let stays = left(items.length, kept, least.items);
	return { bag: { ...bag, items: items.slice(0, stays) }, taken: items.slice(stays) };
}

/** Passes a day over every bag left below. An empty one is gone, and some of what they lost is on sale. */
export function robBags(seed: number, progress: Progress): void {
	let found: Equipment[] = [];
	let bags = progress.bags.map((bag, index) => {
		let key = `${seed}/bag-${progress.day}-${index}`;
		let robbed = rob(bag, key);
		let random = createRandom(`${key}/sold`);
		found.push(...robbed.taken.filter(isEquipment).filter(() => random.bool(BAG_LOSS.sold)));
		return robbed.bag;
	});
	progress.bags = bags.filter((bag) => !isEmpty(bag));
	if (found.length === 0) return;
	let onSale = [...progress.market.found, ...found].slice(-BAG_LOSS.onSale);
	progress.market = { ...progress.market, found: onSale };
}
