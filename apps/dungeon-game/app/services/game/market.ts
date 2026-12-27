/**
 * What the smith and the shop have on show and what they pay, and the magic bags of the Guild. The stock
 * comes from the seed and the day, so it is the same however often the character looks at it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { failure, success } from "@sdxc/result";

import type { Trade } from "./trade";
import type { BagSize, Equipment, GrimoireItem, Item, Market, Progress, TradeId } from "./types";

import { BAGS, LOOT, STOCK } from "./balance";
import { grimoiresOn } from "./grimoires";
import { putItem, roomIn, takeItem } from "./inventory";
import { isDurable } from "./items";
import { noteSpell } from "./library";
import { makeEquipment, rollShape } from "./loot";
import { isPriceless, isTraded, pricesOf } from "./prices";
import { standingOf } from "./reputation";
import { charge, TradeError } from "./trade";
import { BAG_SIZES } from "./types";

/** A piece on sale. */
export interface Offer {
	item: Equipment | GrimoireItem;
	price: number;
	/** Whether other adventurers found it in a bag the character lost. */
	isFound: boolean;
}

/** The shops of a playthrough that has not bought or lost anything. */
export function newMarket(): Market {
	return { bought: [], found: [], lost: [] };
}

/** Whether an item is of what a building deals in: the smith what is worn in a fight, the shop the rest, and nobody what the smith gives away. */
export function trades(building: TradeId, item: Item): boolean {
	if (building === "guild" || !isTraded(item)) return false;
	return isDurable(item) === (building === "smith");
}

/** How often each type is on show in each shop: what is worn in a fight, and what is not. */
const SHELVES = {
	smith: { ...LOOT.types, accessory: 0 },
	shop: { weapon: 0, shield: 0, armor: 0, accessory: 1, focus: 0 },
} as const;

/**
 * What a building has on show today, with what it bought from other adventurers first. The rate is what the
 * place charges for each coin of the town.
 */
export function stockToday(seed: number, progress: Progress, building: TradeId, rate = 1): Offer[] {
	if (building === "guild") return [];
	let { deepest, jobs, market, reputation } = progress;
	let level = Math.max(1, jobs.depth ?? deepest);
	let most = STOCK.best[standingOf(reputation)];
	let made = Array.from({ length: STOCK[building] }, (_, place) => {
		let id = `${building}-${progress.day}-${place}`;
		let random = createRandom(seed).derive(`stock-${id}`);
		let shape = rollShape(random, SHELVES[building]);
		return makeEquipment(random, id, { level, most, isNew: true, shape });
	});
	let isOnShow = (item: Offer["item"]) =>
		trades(building, item) && !market.bought.includes(item.id);
	let found = market.found.filter(isOnShow);
	let books = building === "shop" ? grimoiresOn(seed, progress, progress.day) : [];
	return [...found, ...books.filter(isOnShow), ...made.filter(isOnShow)].map((item) => ({
		item,
		price: pricesOf(progress, item, { rate }).buy,
		isFound: found.some(({ id }) => id === item.id),
	}));
}

/**
 * Buys a piece on show, which goes in the bag. Fails with `nothing` for one that is no longer there,
 * `full` when the bag has no room, and `no-coins`.
 */
export function buyOffer(
	seed: number,
	progress: Progress,
	building: TradeId,
	id: string,
	rate = 1,
): Trade {
	let offer = stockToday(seed, progress, building, rate).find(({ item }) => item.id === id);
	if (offer === undefined) return failure(new TradeError("nothing"));
	if (roomIn(progress, "bag") === 0) return failure(new TradeError("full"));
	let trade = charge(progress, offer.price);
	if (trade.status === "failure") return trade;
	putItem(progress, "bag", offer.item);
	if (offer.item.type === "grimoire")
		noteSpell(progress.library, offer.item.spell, { kind: "shop" });
	let { bought, found } = progress.market;
	progress.market = {
		...progress.market,
		bought: offer.isFound ? bought : [...bought, id],
		found: found.filter((item) => item.id !== id),
	};
	return trade;
}

/**
 * Sells an item from the bag, or some of a stack of parts, to a building that trades in it. Fails with
 * `nothing` when it is not in the bag or the building does not want it, and `mythic` for what has no price.
 */
export function sellItem(
	progress: Progress,
	building: TradeId,
	id: string,
	count = Infinity,
): Trade {
	let item = progress.bag.items.find((one) => one.id === id);
	if (item === undefined || !trades(building, item) || count <= 0) {
		return failure(new TradeError("nothing"));
	}
	if (isPriceless(item)) return failure(new TradeError("mythic"));
	let paid = pricesOf(progress, item, { count }).sell;
	takeItem(progress, "bag", id, count);
	progress.coins += paid;
	return success(paid);
}

/** The next magic bag the Guild sells, or null for whoever carries the largest. */
export function nextBag({ bag }: Progress): BagSize | null {
	return BAG_SIZES[BAG_SIZES.indexOf(bag.size) + 1] ?? null;
}

/** Buys a larger magic bag, and moves everything to it. Fails with `owned` for one no larger, and `no-coins`. */
export function buyBag(progress: Progress, size: BagSize): Trade {
	if (BAG_SIZES.indexOf(size) <= BAG_SIZES.indexOf(progress.bag.size)) {
		return failure(new TradeError("owned"));
	}
	let trade = charge(progress, BAGS[size].price);
	if (trade.status === "success") progress.bag = { ...progress.bag, size };
	return trade;
}
