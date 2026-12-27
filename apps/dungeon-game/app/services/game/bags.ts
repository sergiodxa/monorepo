/**
 * The bags left where the character fell, and what other adventurers do to them: each day they take
 * crystals first, coins next and items at the end, fewer the deeper the floor, and sell some in town. One
 * who thinks well of the character brings a piece back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { AdventurerId } from "./economy/state";
import type { DroppedBag, Equipment, Item, LostBag, Progress, Speech } from "./types";

import { BAG_LOSS } from "./balance";
import { putItem } from "./inventory";
import { isEquipment } from "./items";
import { isTraded, worthOf } from "./prices";
import { hasStanding } from "./reputation";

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

/** What names a bag for as long as it lies there: the place where it fell. */
function nameOf({ floor, room, x, y }: DroppedBag): string {
	return [floor, room, x, y].join("/");
}

/**
 * Passes a day over every bag left below. An empty one is gone, and some of what they lost is on sale,
 * all but the free pieces of the smith, which nobody buys.
 */
export function robBags(seed: number, progress: Progress): void {
	let found: Equipment[] = [];
	let sold = new Map<string, string[]>();
	let bags = progress.bags.map((bag, index) => {
		let key = `${seed}/bag-${progress.day}-${index}`;
		let robbed = rob(bag, key);
		let random = createRandom(`${key}/sold`);
		let taken = robbed.taken.filter(isEquipment).filter(() => random.bool(BAG_LOSS.sold));
		let wanted = taken.filter(isTraded);
		found.push(...wanted);
		if (wanted.length > 0)
			sold.set(
				nameOf(bag),
				wanted.map(({ id }) => id),
			);
		return robbed.bag;
	});
	progress.bags = bags.filter((bag) => !isEmpty(bag));
	let onSale = [...progress.market.found, ...found].slice(-BAG_LOSS.onSale);
	let lost = noteSold(progress.market.lost, sold).filter(({ bag, items, kept }) => {
		let isBelow = progress.bags.some((one) => nameOf(one) === bag);
		return isBelow || kept !== null || onSale.some(({ id }) => items.includes(id));
	});
	progress.market = { ...progress.market, found: onSale, lost };
}

/** Adds what was sold today to the bags it came from. */
function noteSold(lost: ReadonlyArray<LostBag>, sold: ReadonlyMap<string, string[]>): LostBag[] {
	let before = lost.map((one) => ({ ...one, items: [...one.items, ...(sold.get(one.bag) ?? [])] }));
	let news = [...sold].filter(([bag]) => lost.every((one) => one.bag !== bag));
	return [...before, ...news.map(([bag, items]) => ({ bag, items, friend: null, kept: null }))];
}

/**
 * Has a friend look for something of the character's: the most valuable piece still on sale from a bag
 * nobody has helped with yet comes off the shelf, and waits with them.
 */
function rescue(progress: Progress, friend: AdventurerId): void {
	let { market } = progress;
	for (let bag of market.lost) {
		if (bag.friend !== null) continue;
		let pieces = market.found.filter(({ id }) => bag.items.includes(id));
		let [best] = pieces.sort((one, other) => worthOf(other) - worthOf(one));
		if (best === undefined) continue;
		progress.market = {
			...market,
			found: market.found.filter((one) => one !== best),
			lost: market.lost.map((one) => (one === bag ? { ...one, friend, kept: best } : one)),
		};
		return;
	}
}

/**
 * The lost piece an adventurer gives back to someone the town thinks well of, for free and once for each
 * bag; it goes in the bag, or waits with them until it has room. What somebody who is absent had kept,
 * the others hand over. Null when they have nothing to give.
 */
export function returnLost(
	progress: Progress,
	friend: AdventurerId,
	absent: ReadonlyArray<AdventurerId> = [],
): Speech["returned"] | null {
	let keepers = [friend, ...absent];
	let keptBy = () =>
		progress.market.lost.find(
			(one) => one.kept !== null && one.friend !== null && keepers.includes(one.friend),
		);
	if (keptBy() === undefined && hasStanding(progress, "good")) rescue(progress, friend);
	let bag = keptBy();
	if (bag === undefined || bag.kept === null) return null;
	let item = bag.kept;
	if (!putItem(progress, "bag", item)) return { item, isWaiting: true };
	bag.kept = null;
	return { item, isWaiting: false };
}
