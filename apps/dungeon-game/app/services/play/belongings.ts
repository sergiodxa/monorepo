/**
 * The inventory under way: the item the player chose, what can be done with it right now, and doing it.
 * Nothing leaves the bag for good without a question.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { ItemReason } from "~/app/services/game/inventory";
import type { Hand, Item, Progress, Slot } from "~/app/services/game/types";

import { otherHand } from "~/app/services/game/gear";
import { canEquip, equip, findItem, swapHands, unequip } from "~/app/services/game/inventory";
import { isEquipment, isStack, isTwoHanded, needsHand, slotsOf } from "~/app/services/game/items";

import type { HandChoice } from "./hand-choice";
import type { Play } from "./play";

import { pointAt } from "./focus";
import { improveOption } from "./gem-words";
import { handChoices, handOf } from "./hand-choice";
import { holdingOf } from "./item-words";
import { itemName } from "./items";
import { setNotes } from "./set-book";

/** Something that can be done with the item chosen: the `intent` of its button, and what it says. */
export interface ItemAction {
	intent: string;
	text: string;
}

/** What can be done with an item now, and what is good to know before. */
export interface ItemOptions {
	/** The hands it can go in, or the other one for what is in a hand. */
	hands: HandChoice[];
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
		return chosen !== null && isStack(chosen) && this.#isOne ? { ...chosen, count: 1 } : chosen;
	}

	/** What can be done with the item chosen. What cannot is told with its reason instead. */
	get options(): ItemOptions {
		let { engine, t } = this.#play;
		let { isCalm, progress } = engine;
		let found = this.#chosen === null ? null : findItem(progress, this.#chosen);
		let actions: ItemAction[] = [];
		let notes: string[] = [];
		if (found === null) return { hands: [], actions, notes };
		let { item, place } = found;
		let gems = improveOption(t, engine, item);
		notes.push(...gems.notes);
		if (isEquipment(item)) notes.push(...setNotes(t, progress, item.unique));
		if ("slot" in place) {
			let reason = canTakeOff(progress, place.slot, isCalm);
			if (reason === null) actions.push({ intent: "take-off", text: t("belongings.takeOff") });
			else notes.push(t(`belongings.reasons.${reason}`));
			return { hands: this.#otherHand(item), actions: [...actions, ...gems.actions], notes };
		}
		if (item.type === "grimoire") actions.push({ intent: "read", text: t("belongings.read") });
		let hands = handChoices(t, progress, item);
		if (hands.length === 0 && slotsOf(item).length > 0) {
			let reason = canEquip(progress, item.id, { isCalm });
			if (reason === null) actions.push({ intent: "equip", text: t("belongings.equip") });
			else notes.push(t(`belongings.reasons.${reason}`));
		}
		notes.push(...this.#handNotes(item));
		return { hands, actions: [...actions, ...gems.actions, ...this.#dropActions(item)], notes };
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

	/** Puts on the item chosen, in the hand the player chose for what goes in either. */
	equip(hand?: Hand): void {
		let { engine } = this.#play;
		let id = this.#chosen;
		if (id === null) return;
		let done = equip(engine.progress, id, { isCalm: engine.isCalm, hand });
		this.#finish(isFailure(done) ? null : "equip", id);
	}

	/**
	 * Holds the item chosen in a hand, from the bag or from the other hand, which takes what this one
	 * held. A weapon for both hands takes the two, and anything else that goes in no hand only sounds.
	 */
	hold(hand: Hand): void {
		let { progress } = this.#play.engine;
		let { chosen } = this;
		if (chosen === null || !(needsHand(chosen) || isTwoHanded(chosen))) {
			this.#finish(null, this.#chosen);
			return;
		}
		let held = handOf(progress, chosen);
		if (held === null) {
			this.equip(needsHand(chosen) ? hand : undefined);
			return;
		}
		let isMoved = held !== hand && !isFailure(swapHands(progress));
		this.#finish(isMoved ? "equip" : null, chosen.id);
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

	/** The hand a piece could be moved to, with what comes to its place; none for what is in no hand. */
	#otherHand(item: Item): HandChoice[] {
		let { engine, t } = this.#play;
		let { gear } = engine.progress;
		let from = handOf(engine.progress, item);
		if (from === null) return [];
		let hand = otherHand(from);
		let held = holdingOf(gear, hand);
		let holds = held === null ? null : itemName(t, held);
		let text = t(`belongings.hands.move.${hand}`);
		let also = holds === null ? "" : t(`belongings.hands.trade.${from}`, { item: holds });
		return [
			{ hand, holds, text, also, isBoth: false, brief: "", better: "", worse: "", reason: null },
		];
	}

	/** What a weapon for both hands puts away. */
	#handNotes(item: Item): string[] {
		let { engine, t } = this.#play;
		let { left, right } = engine.progress.gear;
		if (!isTwoHanded(item)) return [];
		let names = [left, right].flatMap((held) => (held === null ? [] : itemName(t, held)));
		if (names.length === 0) return [];
		return [t("belongings.frees", { item: names.join(", ") })];
	}

	/** The ways to let go of an item of the bag. */
	#dropActions(item: Item): ItemAction[] {
		let { engine, t } = this.#play;
		let verb = engine.place === "floor" ? ("drop" as const) : ("discard" as const);
		if (!isStack(item) || item.count === 1) {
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
