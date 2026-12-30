/**
 * Commissions: a piece made to order, with the type, the material and some of its properties chosen, for
 * parts brought from the dungeon and more coins than a shop asks. An artisan learns only from the
 * commissions received, and remembers who brought them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { success } from "@sdxc/result";

import type { Shape } from "../loot";
import type { EffectId, Equipment, PartKind, Property, Rarity } from "../types";

import { EFFECT_AMOUNTS, LEVEL_POWER, RARITY } from "../balance";
import { listPrice, materialsOf } from "../items";
import { isCounted, powersFor } from "../loot";

import type { Account, ArtisanId, CommissionRequest, EconomyProgress, Outcome } from "./state";

import {
	COMMISSION,
	EFFECT_PARTS,
	PARTS_NEEDED,
	PIECE_PARTS,
	RARE_METAL,
	SKILL,
	WORKMANSHIP,
} from "./balance";
import { askedFrom, tripEarnings } from "./expedition";
import { refuse, spend, withEconomy } from "./state";

/** The rarities an artisan can reach; the ones above are only found in the dungeon. */
export const MADE = ["common", "uncommon", "rare", "epic"] as const satisfies ReadonlyArray<Rarity>;

/** Parts of monsters, counted by kind. */
export type Parts = Partial<Record<PartKind, number>>;

/** The artisan who makes a kind of piece. */
export function artisanFor(piece: Shape): ArtisanId {
	if (piece.type === "weapon" || piece.type === "focus") return "smith";
	return piece.type === "accessory" ? "jeweler" : "armorer";
}

/** The most properties an artisan can give a piece, from the commissions received so far. */
export function masteryOf({ artisans }: EconomyProgress, artisan: ArtisanId): number {
	return SKILL.filter((needed) => artisans[artisan].received >= needed).length - 1;
}

/** What an artisan multiplies their prices by for a loyal customer, less with each commission. */
export function loyaltyOf({ artisans }: EconomyProgress, artisan: ArtisanId): number {
	let off = artisans[artisan].received * COMMISSION.loyalty;
	return 1 - Math.min(COMMISSION.mostLoyalty, off);
}

/** The rarity a piece with a number of properties has. */
export function rarityOf(properties: number): Rarity {
	return MADE.find((rarity) => properties <= RARITY[rarity].properties.to) ?? "epic";
}

/** The piece a request asks for, whole and with some properties. */
function pieceOf(id: string, request: CommissionRequest, properties: Property[]): Equipment {
	let { level, material, piece } = request;
	let made = { id, rarity: rarityOf(request.properties), level, properties, unique: null };
	if (piece.type === "accessory") return { ...made, ...piece };
	return { ...made, ...piece, material: material ?? "iron", condition: 1 };
}

/**
 * The coins of a commission: always more than the same piece in a shop, never less than a few trips to its
 * floor, and less for a loyal customer.
 */
export function commissionPrice(account: Account, request: CommissionRequest): number {
	let { level, piece, properties } = request;
	let { least, price } = COMMISSION;
	let shop = listPrice(pieceOf("", request, [])) * price;
	let trips = (least.base + properties * least.property) * tripEarnings(level);
	let loyalty = loyaltyOf(account.economy, artisanFor(piece));
	return askedFrom(account.reputation, Math.max(shop, trips) * loyalty);
}

/** The parts a commission takes: some for the piece, and some for each of its properties. */
export function partsNeeded({ chosen, piece, properties }: CommissionRequest): Parts {
	let own = PIECE_PARTS[piece.type];
	let open = Math.max(0, properties - chosen.length);
	let parts: Parts = { [own]: PARTS_NEEDED.base + open * PARTS_NEEDED.open };
	for (let effect of chosen) {
		let part = EFFECT_PARTS[effect];
		if (part === null) continue;
		parts[part] = (parts[part] ?? 0) + PARTS_NEEDED.chosen;
	}
	return parts;
}

/** The days an artisan needs for a piece. */
export function daysOfWork({ properties }: CommissionRequest): number {
	return COMMISSION.days.base + properties * COMMISSION.days.property;
}

/** What stands in the way of a request before coins and parts, or null. */
function objection(
	{ deepest, economy }: Account,
	request: CommissionRequest,
): "nothing" | "material" | "level" | "skill" | null {
	let { chosen, level, material, piece, properties } = request;
	let least = piece.type === "accessory" ? 1 : 0;
	let mastery = masteryOf(economy, artisanFor(piece));
	let effects = powersFor(piece);
	let isPlain = Number.isInteger(properties) && new Set(chosen).size === chosen.length;
	if (!isPlain || properties < least || chosen.length > Math.min(COMMISSION.chosen, properties)) {
		return "nothing";
	}
	if (chosen.some((effect) => !effects.includes(effect))) return "nothing";
	if (piece.type === "accessory" ? material !== null : material === null) return "material";
	let materials = materialsOf(pieceOf("", request, []));
	if (material !== null && !materials.includes(material)) return "material";
	if (!Number.isInteger(level) || level < 1 || level > Math.max(1, deepest)) return "level";
	if (properties > mastery) return "skill";
	return material === RARE_METAL.material && mastery < RARE_METAL.mastery ? "skill" : null;
}

/**
 * Orders a piece, paid at once; the caller takes the answered `parts` from what the character has. Fails
 * with `busy` while the artisan has another order, `skill`, `level` for a floor never reached, `material`,
 * `nothing` for properties the piece cannot have, `parts` and `no-coins`.
 */
export function commission<A extends Account>(
	account: A,
	request: CommissionRequest,
	held: Parts,
): Outcome<A, { parts: Parts; ready: number }> {
	let { day, economy } = account;
	let artisan = artisanFor(request.piece);
	let { order, received } = economy.artisans[artisan];
	if (order !== null) return refuse("busy");
	let reason = objection(account, request);
	if (reason !== null) return refuse(reason);
	let parts = partsNeeded(request);
	let isShort = Object.entries(parts).some(
		([part, count]) => (held[part as PartKind] ?? 0) < count,
	);
	if (isShort) return refuse("parts");
	let price = commissionPrice(account, request);
	let paid = spend(account, price);
	if (paid === null) return refuse("no-coins");
	let ready = day + daysOfWork(request);
	let taken = { id: `${artisan}-order-${received + 1}`, request, ready };
	let artisans = { ...economy.artisans, [artisan]: { received: received + 1, order: taken } };
	return success({ account: withEconomy(paid, { artisans }), coins: price, parts, ready });
}

/** A property an artisan gives a piece, a little better than what is found for the same floor. */
function workInto(effect: EffectId, level: number, share: number): Property {
	if (isCounted(effect)) return { effect, amount: EFFECT_AMOUNTS[effect] };
	let amount = EFFECT_AMOUNTS[effect] * (1 + (level - 1) * LEVEL_POWER) * share;
	return { effect, amount: Math.round(amount * 100) / 100 };
}

/** Makes the piece of an order: the properties chosen, and the rest by the artisan's own inspiration. */
export function makeOrder(seed: number, id: string, request: CommissionRequest): Equipment {
	let random = createRandom(seed).derive(`commission-${id}`);
	let { chosen, level, piece, properties } = request;
	let others = random.shuffle(powersFor(piece).filter((effect) => !chosen.includes(effect)));
	let effects = [...chosen, ...others].slice(0, properties);
	let { from, to } = WORKMANSHIP;
	return pieceOf(
		id,
		request,
		effects.map((effect) => workInto(effect, level, random.int(from, to) / 100)),
	);
}

/**
 * Picks up a finished piece, which the caller puts in the bag or the chest before keeping the answer.
 * Fails with `nothing` without an order, and `unfinished` before its day.
 */
export function collectOrder<A extends Account>(
	account: A,
	seed: number,
	artisan: ArtisanId,
): Outcome<A, { item: Equipment }> {
	let { artisans } = account.economy;
	let { order, received } = artisans[artisan];
	if (order === null) return refuse("nothing");
	if (order.ready > account.day) return refuse("unfinished");
	let next = withEconomy(account, {
		artisans: { ...artisans, [artisan]: { received, order: null } },
	});
	return success({ account: next, coins: 0, item: makeOrder(seed, order.id, order.request) });
}
