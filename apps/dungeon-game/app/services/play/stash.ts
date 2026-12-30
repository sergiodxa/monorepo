/**
 * The chest at home under way: moving items and coins between it and the bag. Everything that moves can
 * move back, so nothing here is asked about; what belongs in the Collection goes to its showcase.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Store } from "~/app/services/game/inventory";
import type { Hand, Item, Progress } from "~/app/services/game/types";

import { isCollected } from "~/app/services/game/collection";
import { hasShowcase } from "~/app/services/game/economy/home";
import { equip, findItem, moveItem, storeCoins, takeCoins } from "~/app/services/game/inventory";
import { isTwoHanded, needsHand } from "~/app/services/game/items";

import type { Play } from "./play";

import { pointAt, settleFocus } from "./focus";
import { itemName } from "./items";

/** Whether an item goes in the showcase, which only the two largest homes have. */
function isForShowcase({ economy }: Progress, item: Item): boolean {
	return hasShowcase(economy) && isCollected(item);
}

/** The items the chest shows: everything at home but what is in the showcase. */
export function ordinaryIn(progress: Progress): Item[] {
	return progress.chest.items.filter((item) => !isForShowcase(progress, item));
}

/** Holds an item of the bag or of the chest in a hand, answering what to say and whether it did; null for something no hand holds. */
export function holdItem(
	{ engine, sounds, t }: Play,
	id: string,
	hand: Hand,
): { did: boolean; says: () => string } | null {
	let { progress } = engine;
	let item = findItem(progress, id)?.item;
	if (item === undefined || !(needsHand(item) || isTwoHanded(item))) {
		sounds.play("refuse", 0.4);
		return null;
	}
	let done = equip(progress, id, {
		hand: needsHand(item) ? hand : undefined,
		isCalm: engine.isCalm,
	});
	if (isFailure(done)) {
		let { reason } = done.error;
		sounds.play("refuse", 0.4);
		return { did: false, says: () => t(`belongings.reasons.${reason}`) };
	}
	let into = isTwoHanded(done.data) ? ("both" as const) : hand;
	let name = itemName(t, done.data);
	return { did: true, says: () => t(`belongings.hands.held.${into}`, { item: name }) };
}

/** The chest of one page. */
export class Stash {
	/** What just happened, written each time it is shown so it follows a change of language. */
	says: () => string = () => "";
	#play: Play;

	/** Opens the chest of the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Lifts the lid. */
	open(): void {
		this.says = () => this.#play.t("belongings.chest.greeting");
	}

	/** Closes it, and lets the game go on. */
	leave(): void {
		this.#play.engine.closeChest();
		void this.#play.update();
	}

	/** Moves an item to the other side, with the pointer on what takes its place. */
	move(id: string): void {
		let { engine, t } = this.#play;
		let { progress } = engine;
		let from: Store = progress.bag.items.some((item) => item.id === id) ? "bag" : "chest";
		let to: Store = from === "bag" ? "chest" : "bag";
		let before = this.#stopsBeside(id);
		let moved = moveItem(progress, id, to);
		if (isFailure(moved)) {
			this.#answer(to === "chest" ? "full" : "bagFull", false);
			return;
		}
		let name = itemName(t, moved.data);
		let isKept = to === "chest" && isForShowcase(progress, moved.data);
		this.says = () => {
			if (isKept) return t("belongings.collection.stored", { item: name });
			return t(`belongings.chest.${to === "chest" ? "stored" : "taken"}`, { item: name });
		};
		this.#keep(this.#after(before));
	}

	/** Holds an item of either side in a hand. What comes off goes where the item was. */
	hold(id: string, hand: Hand): void {
		let before = this.#stopsBeside(id);
		let held = holdItem(this.#play, id, hand);
		if (held === null) return;
		this.says = held.says;
		if (held.did) this.#keep(this.#after(before));
		else void this.#play.update();
	}

	/** Stores everything that fits, the best in the Collection, or takes out of the chest what fits. */
	moveAll(to: Store): void {
		let { progress } = this.#play.engine;
		let from: Store = to === "bag" ? "chest" : "bag";
		let items = from === "bag" ? [...progress.bag.items] : ordinaryIn(progress);
		let moved = items.filter(({ id }) => !isFailure(moveItem(progress, id, to)));
		let isKept = to === "chest" && moved.some((item) => isForShowcase(progress, item));
		if (items.length === 0) this.#answer(from === "bag" ? "noneCarried" : "noneStored", false);
		else if (moved.length === 0) this.#answer(to === "chest" ? "full" : "bagFull", false);
		else if (isKept) {
			this.says = () => this.#play.t("belongings.collection.storedAll");
			this.#keep();
		} else this.#answer(to === "chest" ? "storedAll" : "takenAll", true);
	}

	/** Moves all the coins to one side. */
	moveCoins(to: Store): void {
		let { progress } = this.#play.engine;
		let moved =
			to === "chest"
				? storeCoins(progress, progress.coins)
				: takeCoins(progress, progress.chest.coins);
		if (moved === 0) this.#play.sounds.play("refuse", 0.4);
		else {
			this.#play.sounds.play("coins", 0.5);
			this.#play.playthrough.save();
		}
		void this.#play.update();
	}

	/** Says how a change of several things went, and keeps it when there was one. */
	#answer(
		key: "full" | "bagFull" | "storedAll" | "takenAll" | "noneCarried" | "noneStored",
		did: boolean,
	): void {
		this.says = () => this.#play.t(`belongings.chest.${key}`);
		if (did) this.#keep();
		else {
			this.#play.sounds.play("refuse", 0.4);
			void this.#play.update();
		}
	}

	/** The ids of what the pointer goes along on one side. */
	#stopsOn(side: Store): string[] {
		let { progress } = this.#play.engine;
		return (side === "bag" ? progress.bag.items : ordinaryIn(progress)).map(({ id }) => id);
	}

	/** The side an item is on, and its place there. */
	#stopsBeside(id: string): { side: Store; index: number } {
		let { bag } = this.#play.engine.progress;
		let side: Store = bag.items.some((item) => item.id === id) ? "bag" : "chest";
		return { side, index: this.#stopsOn(side).indexOf(id) };
	}

	/** What is now where an item was, or the last thing before it; null once that side has nothing. */
	#after({ index, side }: { side: Store; index: number }): string | null {
		let stops = this.#stopsOn(side);
		return stops[Math.min(index, stops.length - 1)] ?? null;
	}

	/** Sounds and keeps a change, and moves the pointer when it says where. With nothing left anywhere it goes to a button. */
	#keep(id?: string | null): void {
		this.#play.sounds.play("equip", 0.4);
		this.#play.playthrough.save();
		void this.#play.update().then(() => {
			if (id !== undefined) pointAt(id);
			settleFocus('button[value="store-all"]');
		});
	}
}
