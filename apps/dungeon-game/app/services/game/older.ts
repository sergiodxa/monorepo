/**
 * What an older save has that the game no longer does, given back in its place before anything is checked: a piece
 * ordered from an artisan is finished, and parts of monsters are coins. The save remembers it until the character is told.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Loose } from "./loose";
import type { Equipment, PartKind } from "./types";

import { makeOrder } from "./economy/orders";
import { COMMISSION } from "./economy/state";
import { isLoose } from "./loose";
import { countGathered } from "./requests/older";
import { PARTS } from "./types";

/** The full price in coins each part of a monster had when a shop sold it. */
const PART_WORTH: Readonly<Record<PartKind, number>> = {
	wing: 12,
	bone: 15,
	ear: 15,
	fang: 25,
	hide: 40,
};

/** An order as the workshop kept it, whatever day it was for. */
const ORDER = s.object({ id: s.string(), request: COMMISSION });

/** What was given back, which waits in the chest at home, for the character to be told once. */
export const SETTLED = s.object({
	/** How many ordered pieces were finished. */
	pieces: s.number(),
	/** The coins for the parts of monsters. */
	coins: s.number(),
});

/** What was given back for something the game no longer has. */
export type Settled = s.InferOutput<typeof SETTLED>;

/** The pieces the artisans were making, finished. An order nobody can read is left out. */
function finished(seed: unknown, economy: unknown): Equipment[] {
	if (!isLoose(economy) || !isLoose(economy.artisans) || typeof seed !== "number") return [];
	return Object.values(economy.artisans).flatMap((artisan) => {
		let order = s.parseSafe(ORDER, isLoose(artisan) ? artisan.order : null);
		return order.success ? [makeOrder(seed, order.value.id, order.value.request)] : [];
	});
}

/** Whether something is a part of a monster, by itself or lying on a floor. */
function isPart(value: unknown): value is Loose {
	return isLoose(value) && (value.type === "part" || isPart(value.item));
}

/**
 * Anything of a save without the parts of monsters it has, however deep they are, counting the ones it leaves out in
 * `found`. What stays keeps its place.
 */
function withoutParts(value: unknown, found: Map<unknown, number>): unknown {
	if (Array.isArray(value)) {
		return value.flatMap((one: unknown): unknown[] => {
			if (!isPart(one)) return [withoutParts(one, found)];
			let { count, part } = isLoose(one.item) ? one.item : one;
			if (typeof count === "number") found.set(part, (found.get(part) ?? 0) + count);
			return [];
		});
	}
	if (!isLoose(value)) return value;
	return Object.fromEntries(
		Object.entries(value).map(([key, one]) => [
			key,
			isPart(one) ? undefined : withoutParts(one, found),
		]),
	);
}

/** Whether a bag left below still has something once the parts are out of it. One nobody can read stays. */
function hasSomething(bag: unknown): boolean {
	if (!isLoose(bag) || !Array.isArray(bag.items)) return true;
	return bag.items.length > 0 || bag.coins !== 0 || bag.crystals !== 0;
}

/** The trip of a save without the parts of monsters that wait on its floors, which nobody had yet. */
export function tidyTrip(trip: unknown): unknown {
	return withoutParts(trip, new Map());
}

/**
 * The progress of a save with nothing the game no longer has. The parts of monsters go to the hunts somebody was
 * waiting for, and the rest are coins in the chest at home, beside what was on order.
 */
export function settle(seed: unknown, progress: Loose): Loose {
	let found = new Map<unknown, number>();
	let { bags, chest, economy, requests, ...rest } = withoutParts(progress, found) as Loose;
	let gathered = countGathered(requests, found);
	let worth = PARTS.reduce((sum, part) => sum + PART_WORTH[part] * (found.get(part) ?? 0), 0);
	let pieces = finished(seed, economy);
	let kept = { ...rest, economy, requests: gathered, bags: tidyBags(bags, progress.bags) };
	if (pieces.length === 0 && worth === 0) return { ...kept, chest };
	let { coins = 0, items = [] } = isLoose(chest) ? chest : {};
	return {
		...kept,
		chest: {
			coins: typeof coins === "number" ? coins + worth : coins,
			items: Array.isArray(items) ? [...(items as unknown[]), ...pieces] : items,
		},
		settled: { pieces: pieces.length, coins: worth } satisfies Settled,
	};
}

/** The bags left below, without the ones that only had parts of monsters. */
function tidyBags(bags: unknown, before: unknown): unknown {
	if (!Array.isArray(bags) || !Array.isArray(before)) return bags;
	return bags.filter((bag, index) => hasSomething(bag) || !hasSomething(before[index]));
}
