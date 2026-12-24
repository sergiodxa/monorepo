/**
 * The inventory under way: the item the player chose, what can be done with it right now, and doing it.
 * Nothing leaves the bag for good without a question.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { ItemReason } from "~/app/services/game/inventory";
import type { Item, Progress, Slot } from "~/app/services/game/types";

import { canEquip, equip, findItem, unequip } from "~/app/services/game/inventory";
import { isTwoHanded, slotsOf } from "~/app/services/game/items";

import type { Play } from "./play";

import { pointAt } from "./focus";
import { itemName } from "./items";

/** Something that can be done with the item chosen: the `intent` of its button, and what it says. */
export interface ItemAction {
	intent: string;
	text: string;
}

/** What can be done with an item now, and what is good to know before. */
export interface ItemOptions {
	actions: ItemAction[];
	notes: string[];
}

/** Why a worn piece cannot come off, or null when it can. */
function canTakeOff(progress: Progress, slot: Slot, isCalm: boolean): ItemReason | null {
	let done = unequip(structuredClone(progress), slot, { isCalm });
	return isFailure(done) ? done.error.reason : null;
}

/** The inventory of one page. */
export class Belongings {
	/** Whether the inventory is on the page. */
	isOpen = false;
	#chosen: string | null = null;
	/** Whether the question before throwing something away is about one of a stack. */
	#isOne = false;
	#play: Play;

	/** Goes through the things of the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** The item the player chose, wherever it is, or null once it is gone. */
	get chosen(): Item | null {
		if (this.#chosen === null) return null;
		return findItem(this.#play.engine.progress, this.#chosen)?.item ?? null;
	}

	/** What the question before throwing something away is about: the item, or one of a stack. */
	get discarded(): Item | null {
		let { chosen } = this;
		return chosen?.type === "part" && this.#isOne ? { ...chosen, count: 1 } : chosen;
	}

	/** What can be done with the item chosen. What cannot is told with its reason instead. */
	get options(): ItemOptions {
		let { engine, t } = this.#play;
		let { isCalm, progress } = engine;
		let found = this.#chosen === null ? null : findItem(progress, this.#chosen);
		let actions: ItemAction[] = [];
		let notes: string[] = [];
		if (found === null) return { actions, notes };
		let { item, place } = found;
		if ("slot" in place) {
			let reason = canTakeOff(progress, place.slot, isCalm);
			if (reason === null) actions.push({ intent: "take-off", text: t("belongings.takeOff") });
			else notes.push(t(`belongings.reasons.${reason}`));
			return { actions, notes };
		}
		if (item.type === "grimoire") actions.push({ intent: "read", text: t("belongings.read") });
		let slots = slotsOf(item);
		for (let slot of slots) {
			let reason = canEquip(progress, item.id, { isCalm, slot });
			if (reason !== null) {
				notes.push(t(`belongings.reasons.${reason}`));
				continue;
			}
			let hand = slot === "off" ? ("equipOff" as const) : ("equipMain" as const);
			let text = t(slots.length > 1 ? `belongings.${hand}` : "belongings.equip");
			actions.push({ intent: slot === slots[0] ? "equip" : "equip-off", text });
		}
		notes.push(...this.#handNotes(item));
		return { actions: [...actions, ...this.#dropActions(item)], notes: [...new Set(notes)] };
	}

	/** Opens the inventory with nothing chosen. */
	open(): void {
		this.isOpen = true;
		this.#chosen = null;
	}

	/** Puts the inventory away. */
	leave(): void {
		this.isOpen = false;
		void this.#play.update();
	}

	/** Chooses an item, answering whether there is one. An empty place only sounds. */
	choose(id: string): boolean {
		this.#chosen = id;
		if (this.chosen !== null) return true;
		this.#play.sounds.play("refuse", 0.4);
		return false;
	}

	/** Puts on the item chosen, in its usual slot unless told another. */
	equip(slot?: Slot): void {
		let { engine } = this.#play;
		let id = this.#chosen;
		if (id === null) return;
		let done = equip(engine.progress, id, { isCalm: engine.isCalm, slot });
		this.#finish(isFailure(done) ? null : "equip", id);
	}

	/** Opens the grimoire chosen, answering whether it was one. */
	read(): boolean {
		return this.#chosen !== null && this.#play.engine.read(this.#chosen);
	}

	/** Takes off the item chosen, which goes in the bag. */
	takeOff(): void {
		let { engine } = this.#play;
		let id = this.#chosen;
		let found = id === null ? null : findItem(engine.progress, id);
		if (id === null || found === null || !("slot" in found.place)) return;
		let done = unequip(engine.progress, found.place.slot, { isCalm: engine.isCalm });
		this.#finish(isFailure(done) ? null : "equip", id);
	}

	/**
	 * Leaves the item chosen, or one of a stack, on the floor of the dungeon. Anywhere else it would be
	 * lost, so it answers that it has to be asked first.
	 */
	drop(isOne: boolean): "asks" | "done" {
		this.#isOne = isOne;
		if (this.#play.engine.place !== "floor") return "asks";
		this.letGo();
		return "done";
	}

	/** Lets go of what was chosen to drop. The pointer goes to what takes its place in the bag. */
	letGo(): void {
		let { engine } = this.#play;
		let id = this.#chosen;
		if (id === null) return;
		let index = engine.progress.bag.items.findIndex((item) => item.id === id);
		let done = engine.dropItem(id, this.#isOne ? 1 : undefined);
		let { items } = engine.progress.bag;
		let next = items[Math.min(index, items.length - 1)]?.id ?? null;
		this.#finish(isFailure(done) ? null : "drop", next);
	}

	/** What a weapon for two hands, or something for the other hand, does to what the hands hold. */
	#handNotes(item: Item): string[] {
		let { engine, t } = this.#play;
		let { main, off } = engine.progress.gear;
		if (isTwoHanded(item) && off !== null) {
			return [t("belongings.frees", { item: itemName(t, off) })];
		}
		if (slotsOf(item).includes("off") && main !== null && isTwoHanded(main)) {
			return [t("belongings.putsAway", { item: itemName(t, main) })];
		}
		return [];
	}

	/** The ways to let go of an item of the bag. */
	#dropActions(item: Item): ItemAction[] {
		let { engine, t } = this.#play;
		let verb = engine.place === "floor" ? ("drop" as const) : ("discard" as const);
		if (item.type !== "part" || item.count === 1) {
			return [{ intent: "drop", text: t(`belongings.${verb}`) }];
		}
		return [
			{ intent: "drop-one", text: t(`belongings.${verb}One`) },
			{ intent: "drop", text: t(`belongings.${verb}All`) },
		];
	}

	/** Sounds, keeps the playthrough unless the character is on a trip, and moves the pointer. */
	#finish(did: "equip" | "drop" | null, id: string | null): void {
		let { engine, playthrough, sounds } = this.#play;
		sounds.play(did === null ? "refuse" : "equip", 0.5);
		if (did !== null && engine.place !== "floor") playthrough.save();
		void this.#play.update().then(() => pointAt(id));
	}
}
