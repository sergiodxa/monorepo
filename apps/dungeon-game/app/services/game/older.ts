/**
 * What an older save has that the game no longer does, given back in its place before anything is checked: a piece
 * ordered from an artisan is finished. The save remembers it until the character is told.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Equipment } from "./types";

import { makeOrder } from "./economy/orders";
import { COMMISSION } from "./economy/state";

/** Any object of a save that has not been checked yet. */
export type Loose = Record<string, unknown>;

/** Whether something is an object, whose fields can be looked at. */
export function isLoose(value: unknown): value is Loose {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** An order as the workshop kept it, whatever day it was for. */
const ORDER = s.object({ id: s.string(), request: COMMISSION });

/** What was given back, which waits in the chest at home, for the character to be told once. */
export const SETTLED = s.object({
	/** How many ordered pieces were finished. */
	pieces: s.number(),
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

/** The progress of a save with what it had on order in the chest at home, which holds it however full it is. */
export function settle(seed: unknown, progress: Loose): Loose {
	let { chest, economy, ...rest } = progress;
	let pieces = finished(seed, economy);
	if (pieces.length === 0) return progress;
	let { artisans: _, ...kept } = economy as Loose;
	let { coins = 0, items = [] } = isLoose(chest) ? chest : {};
	return {
		...rest,
		economy: kept,
		chest: { coins, items: [...(Array.isArray(items) ? (items as unknown[]) : []), ...pieces] },
		settled: { pieces: pieces.length } satisfies Settled,
	};
}
