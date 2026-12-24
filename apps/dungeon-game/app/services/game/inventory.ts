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

import type { Bag, Chest, Equipment, Item, PartItem, Progress, Slot } from "./types";

import { BAGS } from "./balance";
import { chestSlots } from "./economy/home";
import { createPart, isEquipment, isTwoHanded, slotsOf } from "./items";
import { SLOTS } from "./types";

/**
 * Why something could not be done with an item: it is not there, it does not go in that slot, there is no
 * room for it, or a foe is awake and armor takes time to change.
 */
export type ItemReason = "missing" | "slot" | "full" | "danger";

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

/** How many items fit in the bag or the chest. */
export function capacityOf({ bag, economy }: Progress, store: Store): number {
	return store === "bag" ? BAGS[bag.size].slots : chestSlots(economy);
}

/** The free slots of the bag or the chest. */
export function roomIn(progress: Progress, store: Store): number {
	return Math.max(0, capacityOf(progress, store) - progress[store].items.length);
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

/** Puts an item in the bag or the chest, and answers whether it fit. Equal parts always fit together. */
export function putItem(progress: Progress, store: Store, item: Item): boolean {
	let { items } = progress[store];
	if (item.type === "part") {
		let stack = items.find((one): one is PartItem => one.id === item.id);
		if (stack !== undefined) {
			stack.count += item.count;
			return true;
		}
	}
	if (roomIn(progress, store) === 0) return false;
	items.push(item);
	return true;
}

/**
 * Takes an item out of the bag or the chest, or some of a stack of parts, all of it unless told.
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
	if (item.type === "part" && count < item.count) {
		item.count -= count;
		return createPart(item.part, count);
	}
	progress[store].items = items.filter((one) => one !== item);
	return item;
}

/** What has to come off for an item to go in a slot: what is there, and what its hands need free. */
function displaced({ gear }: Progress, item: Equipment, slot: Slot): Slot[] {
	let slots: Slot[] = [slot];
	if (slot === "main" && isTwoHanded(item)) slots.push("off");
	if (slot === "off" && isTwoHanded(gear.main)) slots.push("main");
	return slots.filter((one) => gear[one] !== null);
}

/** How a piece is put on or taken off. */
export interface WearOptions {
	/** Whether no foe is awake, as `Game.isCalm` tells; armor waits for it, and weapons do not. */
	isCalm?: boolean;
}

/** Whether a slot holds armor, which takes time to change. */
function isArmorSlot(slot: Slot): boolean {
	return slot === "head" || slot === "body" || slot === "feet";
}

/**
 * Wears an item from the bag or the chest, in its usual slot unless told another, and leaves what comes
 * off in the place it came from. A weapon for two hands empties the off hand, and something for the off
 * hand puts such a weapon away.
 */
export function equip(
	progress: Progress,
	id: string,
	{ isCalm = true, slot }: WearOptions & { slot?: Slot } = {},
): Result<Equipment, ItemError> {
	let found = findItem(progress, id);
	if (found === null || !("store" in found.place)) return failure(new ItemError("missing"));
	let {
		item,
		place: { store },
	} = found;
	let into = slot ?? slotsOf(item)[0];
	if (!isEquipment(item) || into === undefined || !slotsOf(item).includes(into)) {
		return failure(new ItemError("slot"));
	}
	if (isArmorSlot(into) && !isCalm) return failure(new ItemError("danger"));
	let off = displaced(progress, item, into);
	if (off.length > roomIn(progress, store) + 1) return failure(new ItemError("full"));
	takeItem(progress, store, id);
	let removed = off.map((one) => progress.gear[one]!);
	let emptied = Object.fromEntries(off.map((one) => [one, null]));
	progress.gear = { ...progress.gear, ...emptied, [into]: item };
	progress[store].items.push(...removed);
	return success(item);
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

/** Moves an item, or some of a stack of parts, between the bag and the chest. */
export function moveItem(
	progress: Progress,
	id: string,
	to: Store,
	count = Infinity,
): Result<Item, ItemError> {
	let from: Store = to === "bag" ? "chest" : "bag";
	let item = progress[from].items.find((one) => one.id === id);
	if (item === undefined || count <= 0) return failure(new ItemError("missing"));
	let stacks = item.type === "part" && progress[to].items.some((one) => one.id === id);
	if (!stacks && roomIn(progress, to) === 0) return failure(new ItemError("full"));
	let moved = takeItem(progress, from, id, count)!;
	putItem(progress, to, moved);
	return success(moved);
}

/**
 * Lets go of an item in the bag, or of some of a stack of parts, for good. `Game.dropItem` leaves it on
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
	options: WearOptions & { slot?: Slot } = {},
): ItemReason | null {
	let result = equip(structuredClone(progress), id, options);
	return isFailure(result) ? result.error.reason : null;
}
