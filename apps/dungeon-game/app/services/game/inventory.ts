/**
 * What the character carries and keeps: wearing and taking off, moving between the magic bag and the
 * chest at home, and leaving things behind. Each function does all of it, or answers why not and
 * changes nothing, so a menu can call it and show the reason.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Bag, Chest, Equipment, Gear, Hand, Item, Progress, Slot, StackItem } from "./types";

import { BAGS, WEAPONS } from "./balance";
import { isCollected } from "./collection";
import { chestSlots, hasShowcase } from "./economy/home";
import { otherHand } from "./gear";
import { isEquipment, isStack, isTwoHanded, needsHand, slotsOf } from "./items";
import { SLOTS } from "./types";

/**
 * Why something could not be done with an item: it is not there, it does not go in that slot, it
 * goes in either hand and none was chosen, there is no room for it, or a foe is awake and armor takes time to change.
 */
export type ItemReason = "missing" | "slot" | "hand" | "full" | "danger";

/** Something that could not be done with an item. */
export class ItemError extends Error {
	/** What stood in the way. */
	readonly reason: ItemReason;

	/** @param reason - What stood in the way. */
	constructor(reason: ItemReason) {
		super(`It could not be done with the item: ${reason}`);
		this.name = "ItemError";
		this.reason = reason;
	}
}

/** The two places that hold items that are not worn. */
export type Store = "bag" | "chest";

/** Where an item is. */
export type Place = { store: Store } | { slot: Slot };

/** The bag of a new playthrough, which the Guild gives. */
export function newBag(): Bag {
	return { size: "basic", items: [] };
}

/** The chest of the borrowed room, empty. */
export function newChest(): Chest {
	return { items: [], coins: 0 };
}

/**
 * Whether an item takes a slot of where it is kept. At home nothing of the Collection does while there is a showcase
 * for it, and without one only the pieces of the sets, which nobody buys, take none.
 */
function takesSlot({ economy }: Progress, item: Item, store: Store): boolean {
	if (store !== "chest") return true;
	if (hasShowcase(economy)) return !isCollected(item);
	return !isEquipment(item) || item.rarity !== "set";
}

/** How many items take a slot of the bag or the chest. */
export function slotsTaken(progress: Progress, store: Store): number {
	return progress[store].items.filter((item) => takesSlot(progress, item, store)).length;
}

/** The slots of the bag or the chest. There is no bag until the Guild gives it. */
export function capacityOf(progress: Progress, store: Store): number {
	let { bag, economy, registered } = progress;
	if (store === "chest") return chestSlots(economy);
	return registered ? BAGS[bag.size].slots : 0;
}

/** The free slots of the bag or the chest. */
export function roomIn(progress: Progress, store: Store): number {
	return Math.max(0, capacityOf(progress, store) - slotsTaken(progress, store));
}

/** Finds an item worn, in the bag or in the chest, or null for one the character does not have. */
export function findItem(progress: Progress, id: string): { item: Item; place: Place } | null {
	for (let slot of SLOTS) {
		let item = progress.gear[slot];
		if (item?.id === id) return { item, place: { slot } };
	}
	for (let store of ["bag", "chest"] as const) {
		let item = progress[store].items.find((one) => one.id === id);
		if (item !== undefined) return { item, place: { store } };
	}
	return null;
}

/** Whether an item fits in the bag or the chest: a free slot, or a stack of the same. */
export function hasRoomFor(progress: Progress, store: Store, item: Item): boolean {
	let isStacked = isStack(item) && progress[store].items.some(({ id }) => id === item.id);
	return isStacked || !takesSlot(progress, item, store) || roomIn(progress, store) > 0;
}

/** Puts an item in the bag or the chest, and answers whether it fit. Gems always fit together. */
export function putItem(progress: Progress, store: Store, item: Item): boolean {
	let { items } = progress[store];
	if (isStack(item)) {
		let stack = items.find((one): one is StackItem => one.id === item.id);
		if (stack !== undefined) {
			stack.count += item.count;
			return true;
		}
	}
	if (!hasRoomFor(progress, store, item)) return false;
	items.push(item);
	return true;
}

/**
 * Takes an item out of the bag or the chest, or some of a stack, all of it unless told.
 * Answers null for one that is not there.
 */
export function takeItem(
	progress: Progress,
	store: Store,
	id: string,
	count = Infinity,
): Item | null {
	let { items } = progress[store];
	let item = items.find((one) => one.id === id);
	if (item === undefined || count <= 0) return null;
	if (isStack(item) && count < item.count) {
		item.count -= count;
		return { ...item, count };
	}
	progress[store].items = items.filter((one) => one !== item);
	return item;
}

/**
 * Whether two pieces can be held at once: a weapon with a shield or an object for spells, or two weapons with a
 * short one. One hand always strikes.
 */
function fitsBeside(item: Equipment, other: Equipment): boolean {
	if (isTwoHanded(item) || isTwoHanded(other)) return false;
	if (item.type !== "weapon" && other.type !== "weapon") return false;
	if (item.type !== "weapon" || other.type !== "weapon") return true;
	return WEAPONS[item.weapon].isShort || WEAPONS[other.weapon].isShort;
}

/**
 * What has to come off for an item to go in a slot: what is there, what its hands need free, and what
 * the other hand cannot keep beside it: a second shield or object, or a long weapon beside another long one.
 */
export function displacedBy(gear: Gear, item: Equipment, slot: Slot): Slot[] {
	let other = isHand(slot) ? otherHand(slot) : null;
	let slots = SLOTS.filter((one) => {
		if (one === slot) return true;
		if (one !== other) return false;
		return gear[one] !== null && !fitsBeside(item, gear[one]);
	});
	return slots.filter((one) => gear[one] !== null);
}

/** The gear with an item in a slot, without what has to come off for it. */
export function gearWith(gear: Gear, item: Equipment, slot: Slot): Gear {
	let emptied = Object.fromEntries(displacedBy(gear, item, slot).map((one) => [one, null]));
	return { ...gear, ...emptied, [slot]: item };
}

/** How a piece is put on or taken off. */
export interface WearOptions {
	/** Whether no foe is awake, as `Game.isCalm` tells; armor waits for it, and weapons do not. */
	isCalm?: boolean;
}

/** Whether a slot is one of the hands. */
function isHand(slot: Slot): slot is Hand {
	return slot === "right" || slot === "left";
}

/** Whether a slot holds armor, which takes time to change. */
function isArmorSlot(slot: Slot): boolean {
	return slot === "head" || slot === "body" || slot === "feet";
}

/**
 * Wears an item from the bag or the chest, and leaves what comes off in the place it came from. What
 * goes in either hand needs the one the player chose, and fails with `hand` without it. A weapon for
 * both hands empties them, anything in a hand puts such a weapon away, and a second shield or long weapon replaces the first.
 */
export function equip(
	progress: Progress,
	id: string,
	{ hand, isCalm = true }: WearOptions & { hand?: Hand } = {},
): Result<Equipment, ItemError> {
	let found = findItem(progress, id);
	if (found === null || !("store" in found.place)) return failure(new ItemError("missing"));
	let {
		item,
		place: { store },
	} = found;
	if (hand === undefined && needsHand(item)) return failure(new ItemError("hand"));
	let into = hand ?? slotsOf(item)[0];
	if (!isEquipment(item) || into === undefined || !slotsOf(item).includes(into)) {
		return failure(new ItemError("slot"));
	}
	if (isArmorSlot(into) && !isCalm) return failure(new ItemError("danger"));
	let off = displacedBy(progress.gear, item, into);
	let removed = off.map((one) => progress.gear[one]!);
	let needed = removed.filter((one) => takesSlot(progress, one, store)).length;
	let freed = takesSlot(progress, item, store) ? 1 : 0;
	if (needed > 0 && needed > roomIn(progress, store) + freed) {
		return failure(new ItemError("full"));
	}
	takeItem(progress, store, id);
	progress.gear = gearWith(progress.gear, item, into);
	progress[store].items.push(...removed);
	return success(item);
}

/**
 * Moves what one hand holds to the other, and what that one holds to the first, without going through
 * the bag. Fails with `slot` for a weapon that fills both hands, and with `missing` for empty ones.
 */
export function swapHands(progress: Progress): Result<Equipment, ItemError> {
	let { left, right } = progress.gear;
	if (isTwoHanded(right)) return failure(new ItemError("slot"));
	let first = right ?? left;
	if (first === null) return failure(new ItemError("missing"));
	progress.gear = { ...progress.gear, right: left, left: right };
	return success(first);
}

/** Takes off what a slot holds and keeps it in the bag, or in the chest. */
export function unequip(
	progress: Progress,
	slot: Slot,
	{ isCalm = true, to = "bag" }: WearOptions & { to?: Store } = {},
): Result<Equipment, ItemError> {
	let item = progress.gear[slot];
	if (item === null) return failure(new ItemError("missing"));
	if (isArmorSlot(slot) && !isCalm) return failure(new ItemError("danger"));
	if (!putItem(progress, to, item)) return failure(new ItemError("full"));
	progress.gear = { ...progress.gear, [slot]: null };
	return success(item);
}

/** Moves an item, or some of a stack, between the bag and the chest. */
export function moveItem(
	progress: Progress,
	id: string,
	to: Store,
	count = Infinity,
): Result<Item, ItemError> {
	let from: Store = to === "bag" ? "chest" : "bag";
	let item = progress[from].items.find((one) => one.id === id);
	if (item === undefined || count <= 0) return failure(new ItemError("missing"));
	if (!hasRoomFor(progress, to, item)) return failure(new ItemError("full"));
	let moved = takeItem(progress, from, id, count)!;
	putItem(progress, to, moved);
	return success(moved);
}

/**
 * Lets go of an item in the bag, or of some of a stack, for good. `Game.dropItem` leaves it on
 * the floor of the dungeon instead.
 */
export function discardItem(
	progress: Progress,
	id: string,
	count = Infinity,
): Result<Item, ItemError> {
	let item = takeItem(progress, "bag", id, count);
	return item === null ? failure(new ItemError("missing")) : success(item);
}

/** Leaves coins in the chest, up to those carried, and answers how many. */
export function storeCoins(progress: Progress, coins: number): number {
	let moved = Math.max(0, Math.min(progress.coins, Math.floor(coins)));
	progress.coins -= moved;
	progress.chest.coins += moved;
	return moved;
}

/** Takes coins from the chest, up to those in it, and answers how many. */
export function takeCoins(progress: Progress, coins: number): number {
	let moved = Math.max(0, Math.min(progress.chest.coins, Math.floor(coins)));
	progress.chest.coins -= moved;
	progress.coins += moved;
	return moved;
}

/** Whether something can be worn right now, without trying it on the playthrough itself. */
export function canEquip(
	progress: Progress,
	id: string,
	options: WearOptions & { hand?: Hand } = {},
): ItemReason | null {
	let result = equip(structuredClone(progress), id, options);
	return isFailure(result) ? result.error.reason : null;
}
