/**
 * What the Guild, the smith and the shop do for coins, as functions over a playthrough's progress.
 * Each one either does all of it or answers with a reason and changes nothing, and each price has
 * its own function, so a menu shows exactly what will be charged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Dye, Look } from "./look";
import type { Standing } from "./reputation";
import type { BeltItem, GearKind, GearMaterials, Progress } from "./types";

import { BELT, CRYSTAL_PRICE, GEAR_PRICES, ITEM_PRICES, PAINT_PRICE, USED } from "./balance";
import { GEAR_KINDS, MATERIALS } from "./gear";
import { hasStanding, surchargeOf } from "./reputation";

/** Why a trade could not be done. */
export type TradeReason =
	| "no-coins"
	| "full"
	| "whole"
	| "owned"
	| "nothing"
	| "busy"
	| "unfinished"
	| "standing";

/** A trade that did not happen, with the reason the keeper gives. */
export class TradeError extends Error {
	/** What stood in the way. */
	readonly reason: TradeReason;

	/** @param reason - What stood in the way. */
	constructor(reason: TradeReason) {
		super(`The trade could not be done: ${reason}`);
		this.name = "TradeError";
		this.reason = reason;
	}
}

/** The coins that changed hands, or why none did. */
export type Trade = Result<number, TradeError>;

/** The prices of a piece in a material: to buy it new, and to mend it from broken to whole. */
function pricesOf(kind: GearKind, material: string): { buy: number; mend: number } {
	let prices: Readonly<Record<string, { buy: number; mend: number }>> = GEAR_PRICES[kind];
	return prices[material]!;
}

/** Takes coins for something, or answers that there are not enough. */
function charge(progress: Progress, price: number): Trade {
	if (progress.coins < price) return failure(new TradeError("no-coins"));
	progress.coins -= price;
	return success(price);
}

/** The coins the Guild pays for every crystal kept at home. */
export function crystalsWorth({ crystals }: Progress): number {
	return crystals * CRYSTAL_PRICE;
}

/** Sells every crystal to the Guild. Fails with `nothing` when there are none. */
export function sellCrystals(progress: Progress): Trade {
	let paid = crystalsWorth(progress);
	if (paid === 0) return failure(new TradeError("nothing"));
	progress.crystals = 0;
	progress.coins += paid;
	return success(paid);
}

/** The coins to mend a piece, or all of them: zero for one that is whole or missing. */
export function repairPrice(progress: Progress, what: GearKind | "all"): number {
	if (what === "all") {
		return GEAR_KINDS.reduce((total, kind) => total + repairPrice(progress, kind), 0);
	}
	let piece = progress.gear[what];
	if (piece === null) return 0;
	let whole = pricesOf(what, piece.material).mend * surchargeOf(progress);
	return Math.ceil(whole * (1 - piece.condition));
}

/**
 * Mends a piece, or all that are worn, back to whole. Fails with `nothing` when the piece is missing,
 * `whole` when there is nothing to mend, and `no-coins`.
 */
export function repair(progress: Progress, what: GearKind | "all"): Trade {
	let pieces = (what === "all" ? GEAR_KINDS : [what]).map((kind) => progress.gear[kind]);
	if (pieces.every((piece) => piece === null)) return failure(new TradeError("nothing"));
	let price = repairPrice(progress, what);
	if (price === 0) return failure(new TradeError("whole"));
	let trade = charge(progress, price);
	if (trade.status === "failure") return trade;
	for (let piece of pieces) if (piece !== null) piece.condition = 1;
	return trade;
}

/** What the smith takes off a price for the piece handed in, which is less the more it is worn. */
export function tradeInValue({ gear }: Progress, kind: GearKind): number {
	let piece = gear[kind];
	if (piece === null) return 0;
	return Math.floor(pricesOf(kind, piece.material).buy * USED.value * piece.condition);
}

/** The coins a new piece costs once the one worn is handed in, down to nothing. */
export function gearPrice<K extends GearKind>(
	progress: Progress,
	kind: K,
	material: GearMaterials[K],
): number {
	let price = Math.round(pricesOf(kind, material).buy * surchargeOf(progress));
	return Math.max(0, price - tradeInValue(progress, kind));
}

/** The standing a character needs before the smith sells them a piece in a material. */
export function standingFor(material: GearMaterials[GearKind]): Standing {
	return material === "orichalcum" ? "good" : "bad";
}

/** Puts a piece on in place of the one worn. */
function wear<K extends GearKind>(
	progress: Progress,
	kind: K,
	piece: { material: GearMaterials[K]; condition: number },
): void {
	progress.gear = { ...progress.gear, [kind]: piece };
}

/**
 * Buys a whole piece and hands the one worn in, better or worse. Fails with `owned` when the one worn
 * is already of that material, `standing` when the smith keeps it for someone better seen, and
 * `no-coins`.
 */
export function buyGear<K extends GearKind>(
	progress: Progress,
	kind: K,
	material: GearMaterials[K],
): Trade {
	if (progress.gear[kind]?.material === material) return failure(new TradeError("owned"));
	if (!hasStanding(progress, standingFor(material))) return failure(new TradeError("standing"));
	let trade = charge(progress, gearPrice(progress, kind, material));
	if (trade.status === "success") wear(progress, kind, { material, condition: 1 });
	return trade;
}

/**
 * Takes a used starting piece for free, so nobody goes down without one. Fails with `owned` when the
 * character still has a piece of that kind, whatever its condition.
 */
export function takeUsed(progress: Progress, kind: GearKind): Trade {
	if (progress.gear[kind] !== null) return failure(new TradeError("owned"));
	wear(progress, kind, { material: MATERIALS[kind][0], condition: USED.condition });
	return success(0);
}

/** The coins to paint the armor any color, or to take the paint off. */
export function paintPrice(progress: Progress): number {
	return Math.round(PAINT_PRICE * surchargeOf(progress));
}

/**
 * Paints the armor, or takes the paint off with `null`, and answers the look to draw and save from
 * then on. Fails with `nothing` without armor, `owned` when it already has that color, and `no-coins`.
 */
export function paint(progress: Progress, look: Look, color: Dye | null): Result<Look, TradeError> {
	if (progress.gear.armor === null) return failure(new TradeError("nothing"));
	if (look.paint === color) return failure(new TradeError("owned"));
	let trade = charge(progress, paintPrice(progress));
	if (trade.status === "failure") return trade;
	return success({ ...look, paint: color });
}

/** The coins one item for the belt costs. */
export function itemPrice(item: BeltItem, progress: Progress): number {
	return Math.round(ITEM_PRICES[item] * surchargeOf(progress));
}

/** Buys one item for the belt. Fails with `full` when no more fit, and `no-coins`. */
export function buyItem(progress: Progress, item: BeltItem): Trade {
	let slot = item === "potion" ? ("potions" as const) : ("stones" as const);
	if (progress.belt[slot] >= BELT[slot]) return failure(new TradeError("full"));
	let trade = charge(progress, itemPrice(item, progress));
	if (trade.status === "success") progress.belt[slot]++;
	return trade;
}
