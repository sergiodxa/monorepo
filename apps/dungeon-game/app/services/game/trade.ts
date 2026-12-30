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
import type {
	ArmorItem,
	BeltItem,
	Durable,
	GearKind,
	GearMaterials,
	Hand,
	PotionKind,
	Progress,
	ShieldItem,
	Slot,
	WeaponItem,
} from "./types";

import {
	ALMS,
	BELT,
	CRYSTAL_PRICE,
	CRYSTALS_BELOW,
	ITEM_PRICES,
	PAINT_PRICE,
	POTION_SHARE,
	SHOP_PAYS,
	SURCHARGE,
	USED,
} from "./balance";
import { addItem, countOf, isPotion, placesOf, POTION_KINDS, SLOT_OF, spendItem } from "./belt";
import { receiveForCrystals } from "./economy/bank";
import { tripEarnings } from "./economy/expedition";
import { fundsOf, keep } from "./economy/state";
import { MATERIALS, pieceOf, plainArmor, plainShield, plainWeapon, twoHanderOf } from "./gear";
import { effectsOf } from "./growth/effects";
import { displacedBy, findItem } from "./inventory";
import { HANDS, isDurable, listPrice, mendPrice, mendTo, salePrice, wearsDown } from "./items";
import { isPriceless, isWanted, stateOf } from "./prices";
import { hasStanding, standingOf, surchargeOf } from "./reputation";
import { SLOTS } from "./types";

/** Why a trade could not be done. */
export type TradeReason =
	| "no-coins"
	| "full"
	| "whole"
	| "owned"
	| "nothing"
	| "busy"
	| "unfinished"
	| "standing"
	| "hand"
	| "mythic";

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

/** Takes coins for something, or answers that there are not enough. */
export function charge(progress: Progress, price: number): Trade {
	if (progress.coins < price) return failure(new TradeError("no-coins"));
	progress.coins -= price;
	return success(price);
}

/** The coins the Guild pays for the crystals kept at home, or for some of the pouch. */
export function crystalsWorth({ crystals }: Progress, pouch = crystals): number {
	return pouch * CRYSTAL_PRICE;
}

/**
 * Sells every crystal kept at home to the Guild, or the ones of the pouch, which the caller empties. The
 * Guild keeps its part from whoever owes, and the answer is the coins the character receives. Fails with
 * `nothing` when there are none.
 */
export function sellCrystals(progress: Progress, pouch?: number): Trade {
	let paid = crystalsWorth(progress, pouch);
	if (paid === 0) return failure(new TradeError("nothing"));
	let { account, coins } = receiveForCrystals(progress, paid);
	if (pouch === undefined) progress.crystals = 0;
	keep(progress, account);
	return success(coins);
}

/** The coins whoever trades below ground pays for some crystals of the pouch. */
export function pouchWorth(crystals: number): number {
	return Math.floor(crystals * CRYSTAL_PRICE * CRYSTALS_BELOW);
}

/**
 * Pays for the crystals of the pouch below ground, whole even to whoever owes the Guild. The caller
 * empties the pouch. Fails with `nothing` when there are none.
 */
export function sellPouch(progress: Progress, crystals: number): Trade {
	let paid = pouchWorth(crystals);
	if (paid === 0) return failure(new TradeError("nothing"));
	progress.coins += paid;
	return success(paid);
}

/** The coins to mend an item, at the rate of the place: zero for one that is whole. */
export function mendingPrice(progress: Progress, item: Durable, rate = 1): number {
	return Math.ceil(mendPrice(item) * surchargeOf(progress) * rate * (1 - item.condition));
}

/** What is worn in a slot, or in all of them, that wears down. */
function wornIn({ gear }: Progress, what: Slot | "all"): Durable[] {
	let slots = what === "all" ? SLOTS : [what];
	return slots.flatMap((slot) => {
		let item = gear[slot];
		return item !== null && wearsDown(item) ? [item] : [];
	});
}

/** The coins to mend what a slot holds, or all that is worn: zero for one that is whole or missing. */
export function repairPrice(progress: Progress, what: Slot | "all", rate = 1): number {
	return wornIn(progress, what).reduce(
		(total, item) => total + mendingPrice(progress, item, rate),
		0,
	);
}

/** Mends some items for their price, or says that all of them are whole. */
function mend(progress: Progress, items: Durable[], rate: number): Trade {
	let price = items.reduce((total, item) => total + mendingPrice(progress, item, rate), 0);
	if (price === 0) return failure(new TradeError("whole"));
	let trade = charge(progress, price);
	if (trade.status === "success") for (let item of items) mendTo(item, 1);
	return trade;
}

/**
 * Mends what a slot holds, or all that is worn, back to whole. Fails with `nothing` when the slot is
 * empty, `whole` when there is nothing to mend, and `no-coins`.
 */
export function repair(progress: Progress, what: Slot | "all", rate = 1): Trade {
	let items = wornIn(progress, what);
	if (items.length === 0) return failure(new TradeError("nothing"));
	return mend(progress, items, rate);
}

/** Mends one item, worn, in the bag or in the chest. Fails like {@link repair}. */
export function repairItem(progress: Progress, id: string, rate = 1): Trade {
	let item = findItem(progress, id)?.item;
	if (item === undefined || !wearsDown(item)) return failure(new TradeError("nothing"));
	return mend(progress, [item], rate);
}

/** The slot a piece goes in: the body, or the hand chosen, which is missing until there is one. */
function slotFor(kind: GearKind, hand?: Hand): Slot | undefined {
	return kind === "armor" ? "body" : hand;
}

/** What comes off for a piece the smith makes, which is what the character hands in. */
function handedIn({ gear }: Progress, kind: GearKind, hand?: Hand): Durable[] {
	let slot = slotFor(kind, hand);
	if (slot === undefined) return [];
	let slots = displacedBy(gear, madeToOrder("", kind, MATERIALS[kind][0]), slot);
	return slots.map((one) => gear[one]).filter((item) => item !== null && isDurable(item));
}

/**
 * What the smith takes off a price for what is handed in, which is less the more it is worn, and nothing
 * for a gift. A piece for a hand needs the hand it goes in; without one nothing is handed in yet.
 */
export function tradeInValue(progress: Progress, kind: GearKind, hand?: Hand): number {
	return handedIn(progress, kind, hand).reduce(
		(sum, piece) =>
			isWanted(piece) ? sum + Math.floor(salePrice(piece) * USED.value * stateOf(piece)) : sum,
		0,
	);
}

/** The coins a new piece costs once what comes off is handed in, down to nothing. */
export function gearPrice<K extends GearKind>(
	progress: Progress,
	kind: K,
	material: GearMaterials[K],
	hand?: Hand,
): number {
	let price = Math.round(listPrice(madeToOrder("", kind, material)) * surchargeOf(progress));
	return Math.max(0, price - tradeInValue(progress, kind, hand));
}

/** The standing a character needs before the smith sells them a piece in a material. */
export function standingFor(material: Durable["material"]): Standing {
	return material === "orichalcum" ? "good" : "bad";
}

/** The item each piece the smith makes to order is. */
interface PieceOf {
	sword: WeaponItem;
	armor: ArmorItem;
	shield: ShieldItem;
}

/** A piece the smith makes to order, whole. */
export function madeToOrder<K extends GearKind>(
	id: string,
	kind: K,
	material: Durable["material"],
): PieceOf[K];
export function madeToOrder(id: string, kind: GearKind, material: Durable["material"]): Durable {
	if (kind === "sword") return plainWeapon(id, material, "long-sword");
	return kind === "armor" ? plainArmor(id, material, "body") : plainShield(id, material);
}

/** Puts a new piece on in place of what has to come off for it. */
function wear(
	progress: Progress,
	kind: GearKind,
	slot: Slot,
	{ material, ...state }: Pick<Durable, "condition" | "isGift" | "material">,
): void {
	let piece = { ...madeToOrder(`made-${++progress.made}`, kind, material), ...state };
	let off = displacedBy(progress.gear, piece, slot).map((one) => [one, null]);
	progress.gear = { ...progress.gear, ...Object.fromEntries(off), [slot]: piece };
}

/** Whether a piece worn is already what the smith would make. */
function isSame(worn: Durable, kind: GearKind, material: Durable["material"]): boolean {
	if (pieceOf(worn) !== kind || worn.material !== material || worn.rarity !== "common")
		return false;
	return worn.type !== "weapon" || worn.weapon === "long-sword";
}

/**
 * Buys a whole piece, wears it in the body or the hand chosen, and hands in what comes off. Fails with
 * `hand` when a piece for a hand has none, `owned` when the one worn there is already the same,
 * `standing` when the smith keeps it for someone better seen, `mythic` when a mythic piece would be handed
 * in, and `no-coins`.
 */
export function buyGear<K extends GearKind>(
	progress: Progress,
	kind: K,
	material: GearMaterials[K],
	hand?: Hand,
): Trade {
	let slot = slotFor(kind, hand);
	if (slot === undefined) return failure(new TradeError("hand"));
	let worn = handedIn(progress, kind, hand);
	if (worn.some((piece) => isSame(piece, kind, material))) return failure(new TradeError("owned"));
	if (worn.some(isPriceless)) return failure(new TradeError("mythic"));
	if (!hasStanding(progress, standingFor(material))) return failure(new TradeError("standing"));
	let trade = charge(progress, gearPrice(progress, kind, material, hand));
	if (trade.status === "success") wear(progress, kind, slot, { material, condition: 1 });
	return trade;
}

/**
 * Takes a used starting piece for free, so nobody goes down without one, and nobody buys it. Fails with `owned` when the
 * character wears one of its kind, whatever its condition, or has no hand free for it, and with `hand`
 * when a piece for a hand has none chosen.
 */
export function takeUsed(progress: Progress, kind: GearKind, hand?: Hand): Trade {
	let { gear } = progress;
	let hasOne = SLOTS.some((slot) => gear[slot] !== null && pieceOf(gear[slot]) === kind);
	let isFull = kind !== "armor" && HANDS.every((one) => gear[one] !== null);
	if (hasOne || isFull || (kind !== "armor" && twoHanderOf(gear) !== null)) {
		return failure(new TradeError("owned"));
	}
	let slot = slotFor(kind, hand);
	if (slot === undefined) return failure(new TradeError("hand"));
	if (gear[slot] !== null) return failure(new TradeError("owned"));
	let [material] = MATERIALS[kind];
	wear(progress, kind, slot, { material, condition: USED.condition, isGift: true });
	return success(0);
}

/** The coins to paint the armor any color, or to take the paint off. */
export function paintPrice(progress: Progress, rate = 1): number {
	return Math.round(PAINT_PRICE * surchargeOf(progress) * rate);
}

/**
 * Paints the armor, or takes the paint off with `null`, and answers the look to draw and save from
 * then on. Fails with `nothing` without armor, `owned` when it already has that color, and `no-coins`.
 */
export function paint(
	progress: Progress,
	look: Look,
	color: Dye | null,
	rate = 1,
): Result<Look, TradeError> {
	if (progress.gear.body === null) return failure(new TradeError("nothing"));
	if (look.paint === color) return failure(new TradeError("owned"));
	let trade = charge(progress, paintPrice(progress, rate));
	if (trade.status === "failure") return trade;
	return success({ ...look, paint: color });
}

/** What an item for the belt is worth before anybody's surcharge, in coins. */
function itemValue(item: BeltItem, { deepest, jobs }: Progress): number {
	let share = isPotion(item) ? POTION_SHARE[item] * tripEarnings(jobs.depth ?? deepest) : 0;
	return Math.max(ITEM_PRICES[item], share);
}

/**
 * The coins one item for the belt costs. A potion follows what a trip to the deepest floor reached before
 * today earns, so it weighs the same however far the character goes, and only changes overnight. The rate
 * is what the place charges for each coin of the town.
 */
export function itemPrice(item: BeltItem, progress: Progress, rate = 1): number {
	return Math.round(itemValue(item, progress) * surchargeOf(progress) * rate);
}

/** The places the belt has for an item: one lot shared by every potion, and another for the stones. */
export function beltPlaces({ attributes, growth }: Progress, item: BeltItem): number {
	return isPotion(item) ? placesOf(effectsOf(growth, attributes)) : BELT.stones;
}

/** How many more of an item fit on the belt now. */
export function beltRoom(progress: Progress, item: BeltItem): number {
	let { belt } = progress;
	let sharing = isPotion(item) ? POTION_KINDS : [item];
	let taken = sharing.reduce((sum, one) => sum + countOf(belt, one), 0);
	return Math.max(0, beltPlaces(progress, item) - taken);
}

/** Buys one item for the belt. Fails with `full` when no more fit, and `no-coins`. */
export function buyItem(progress: Progress, item: BeltItem, rate = 1): Trade {
	if (beltRoom(progress, item) === 0) return failure(new TradeError("full"));
	let trade = charge(progress, itemPrice(item, progress, rate));
	if (trade.status === "failure") return trade;
	if (isPotion(item)) addItem(progress.belt, item);
	else progress.belt[SLOT_OF[item]]++;
	return trade;
}

/** The coins a shop pays for a potion of the belt: the share it pays for anything used, the same everywhere. */
export function potionWorth(potion: PotionKind, progress: Progress): number {
	let pays = SHOP_PAYS[standingOf(progress.reputation)];
	return Math.floor(itemValue(potion, progress) * SURCHARGE.excellent * pays);
}

/** Sells one potion of the belt, which frees its place. Fails with `nothing` when there is none of its kind. */
export function sellPotion(progress: Progress, potion: PotionKind): Trade {
	if (countOf(progress.belt, potion) <= 0) return failure(new TradeError("nothing"));
	let paid = potionWorth(potion, progress);
	spendItem(progress.belt, potion);
	progress.coins += paid;
	return success(paid);
}

/**
 * Whether the church has potions for the character: registered, with none to heal on the belt but a place
 * for one, and without enough to buy it between their coins, their savings and their crystals.
 */
export function needsAlms(progress: Progress): boolean {
	let { belt, registered } = progress;
	if (!registered || belt.potions > 0 || beltRoom(progress, "potion") === 0) return false;
	return fundsOf(progress) + crystalsWorth(progress) < itemPrice("potion", progress);
}

/** Puts the church's potions in the free places of whoever needs them, answering how many it gave. */
export function takeAlms(progress: Progress): number {
	if (!needsAlms(progress)) return 0;
	let given = Math.min(ALMS, beltRoom(progress, "potion"));
	addItem(progress.belt, "potion", given);
	return given;
}
