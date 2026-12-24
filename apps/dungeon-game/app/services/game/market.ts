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

import { BAGS, GRIMOIRES, LOOT, SHOP_PAYS, STOCK, SURCHARGE } from "./balance";
import { putItem, roomIn, takeItem } from "./inventory";
import { isDurable, listPrice } from "./items";
import { makeEquipment, rollShape } from "./loot";
import { knownSpell } from "./magic/progress";
import { SPELL_RANKS, SPELLBOOK, SPELLS } from "./magic/spells";
import { standingOf, surchargeOf } from "./reputation";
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
	return { bought: [], found: [] };
}

/** Whether a building buys an item: the smith what is worn in a fight, and the shop everything else. */
export function trades(building: TradeId, item: Item): boolean {
	if (building === "guild") return false;
	return isDurable(item) === (building === "smith");
}

/** The coins a piece on sale costs: its price, less what it is worn. */
export function salePrice(progress: Progress, item: Item): number {
	let condition = isDurable(item) ? item.condition : 1;
	return Math.max(1, Math.round(listPrice(item) * condition * surchargeOf(progress)));
}

/** The coins a shop pays for an item, or for some of a stack of parts: a share of what it is really worth. */
export function sellPrice(progress: Progress, item: Item, count = Infinity): number {
	let condition = isDurable(item) ? item.condition : 1;
	let some = item.type === "part" ? { ...item, count: Math.min(count, item.count) } : item;
	let worth = listPrice(some) * condition * SURCHARGE.excellent;
	return Math.max(1, Math.floor(worth * SHOP_PAYS[standingOf(progress.reputation)]));
}

/** How often each type is on show in each shop: what is worn in a fight, and what is not. */
const SHELVES = {
	smith: { ...LOOT.types, accessory: 0 },
	shop: { weapon: 0, shield: 0, armor: 0, accessory: 1 },
} as const;

/**
 * The grimoires of the day: one of each rank the depth reached has opened, about a spell the character
 * neither knows nor has a book of already.
 */
function grimoiresToday(seed: number, progress: Progress): GrimoireItem[] {
	let { bag, chest, day, deepest, jobs, magic } = progress;
	let depth = jobs.depth ?? deepest;
	let owned = [...bag.items, ...chest.items].flatMap((item) =>
		item.type === "grimoire" ? [item.spell] : [],
	);
	return SPELL_RANKS.filter((rank) => depth >= GRIMOIRES.from[rank]).flatMap((rank) => {
		let spells = SPELLS.filter(
			(spell) =>
				SPELLBOOK[spell].rank === rank &&
				!owned.includes(spell) &&
				knownSpell(magic, spell) === null,
		);
		if (spells.length === 0) return [];
		let id = `grimoire-${day}-${rank}`;
		let spell = createRandom(seed).derive(`stock-${id}`).pick(spells);
		return [{ type: "grimoire" as const, id, spell }];
	});
}

/** What a building has on show today, with what it bought from other adventurers first. */
export function stockToday(seed: number, progress: Progress, building: TradeId): Offer[] {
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
	let books = building === "shop" ? grimoiresToday(seed, progress) : [];
	return [...found, ...books.filter(isOnShow), ...made.filter(isOnShow)].map((item) => ({
		item,
		price: salePrice(progress, item),
		isFound: found.some(({ id }) => id === item.id),
	}));
}

/**
 * Buys a piece on show, which goes in the bag. Fails with `nothing` for one that is no longer there,
 * `full` when the bag has no room, and `no-coins`.
 */
export function buyOffer(seed: number, progress: Progress, building: TradeId, id: string): Trade {
	let offer = stockToday(seed, progress, building).find(({ item }) => item.id === id);
	if (offer === undefined) return failure(new TradeError("nothing"));
	if (roomIn(progress, "bag") === 0) return failure(new TradeError("full"));
	let trade = charge(progress, offer.price);
	if (trade.status === "failure") return trade;
	putItem(progress, "bag", offer.item);
	let { bought, found } = progress.market;
	progress.market = {
		bought: offer.isFound ? bought : [...bought, id],
		found: found.filter((item) => item.id !== id),
	};
	return trade;
}

/**
 * Sells an item from the bag, or some of a stack of parts, to a building that trades in it. Fails with
 * `nothing` when it is not in the bag or the building does not want it.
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
	let paid = sellPrice(progress, item, count);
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
