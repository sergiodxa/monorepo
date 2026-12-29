/**
 * The two prices of anything the character can own: what it costs and what is paid for it. Every shop, the
 * bank and the menus read them here. They come from the item and its state, wherever it came from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Item, Progress } from "./types";

import { LEAST_PRICE, SHOP_PAYS, SURCHARGE } from "./balance";
import { BANK_PAYS } from "./economy/balance";
import { isDurable, isEquipment, listPrice, salePrice } from "./items";
import { standingOf } from "./reputation";

/** The prices of an item for a character, in coins. */
export interface Prices {
	/** What it costs to buy. */
	buy: number;
	/** What a shop pays for it, which is the same everywhere. */
	sell: number;
	/** What the bank pays for it. */
	bank: number;
}

/** The part of its price a piece keeps: what its worst state leaves, since a mend shows. */
export function stateOf(item: Item): number {
	return isDurable(item) ? Math.min(item.condition, item.mendedFrom ?? 1) : 1;
}

/** What an item is really worth: its price without any surcharge, less what it is worn. */
export function worthOf(item: Item): number {
	return listPrice(item) * stateOf(item) * SURCHARGE.excellent;
}

/**
 * What a playthrough begins with. It is received only once, so it sells, also in the ones that began when
 * it was still marked as a free piece.
 */
const FIRST_PIECES: ReadonlyArray<string> = ["gift-right", "gift-left", "start-body"];

/**
 * Whether an item can be on a shelf of the town. The pieces the smith gives away stay with whoever took
 * them, since there is always another, and nobody wants a piece of the dungeon that is still awake.
 */
export function isTraded(item: Item): boolean {
	if (!isEquipment(item)) return item.type !== "gem";
	return item.isGift !== true || FIRST_PIECES.includes(item.id);
}

/** Whether an item is beyond what anybody can pay: there is one of each mythic piece and of each piece of a set, and it stays. */
export function isPriceless(item: Item): boolean {
	return isEquipment(item) && (item.rarity === "mythic" || item.rarity === "set");
}

/** Whether somebody buys an item from the character, and so whether it can ever become coins. */
export function isWanted(item: Item): boolean {
	return isTraded(item) && !isPriceless(item);
}

/**
 * A price for the state of an item, in whole coins. A damaged piece is always at least a coin under the
 * same one whole, which is the least a mend costs, so mending to sell never pays.
 */
function inState(item: Item, least: number, priceAt: (state: number) => number): number {
	if (!isDurable(item)) return Math.max(least, priceAt(1));
	let whole = Math.max(least + 1, priceAt(item.mendedFrom ?? 1));
	if (item.condition >= 1) return whole;
	return Math.min(whole - 1, Math.max(least, priceAt(stateOf(item))));
}

/**
 * Both prices of an item, or of some of a stack of parts. What is paid is always under what is charged,
 * and goes by what the piece was before any gem.
 *
 * @param rate - What the place charges for each coin of the town; what it pays stays the same.
 */
export function pricesOf(
	{ reputation }: Pick<Progress, "reputation">,
	item: Item,
	{ count = Infinity, rate = 1 }: { count?: number; rate?: number } = {},
): Prices {
	let some = item.type === "part" ? { ...item, count: Math.min(count, item.count) } : item;
	let list = listPrice(some);
	let real = salePrice(some) * SURCHARGE.excellent;
	let standing = standingOf(reputation);
	let pays = SHOP_PAYS[standing];
	let charges = SURCHARGE[standing] * rate;
	return {
		buy: inState(some, Math.ceil(LEAST_PRICE.buy * rate), (state) =>
			Math.round(list * state * charges),
		),
		sell: inState(some, LEAST_PRICE.sell, (state) => Math.floor(real * state * pays)),
		bank: inState(some, LEAST_PRICE.sell, (state) => Math.floor(real * state * BANK_PAYS)),
	};
}
