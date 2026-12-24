/**
 * The chest at home under way: moving items and coins between it and the bag. Everything that moves can
 * move back, so nothing here is asked about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Store } from "~/app/services/game/inventory";

import { moveItem, storeCoins, takeCoins } from "~/app/services/game/inventory";

import type { Play } from "./play";

import { pointAt } from "./focus";
import { itemName } from "./items";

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

	/** Moves an item to the other side, with the pointer on the one that takes its place. */
	move(id: string): void {
		let { engine, t } = this.#play;
		let { progress } = engine;
		let from: Store = progress.bag.items.some((item) => item.id === id) ? "bag" : "chest";
		let to: Store = from === "bag" ? "chest" : "bag";
		let index = progress[from].items.findIndex((item) => item.id === id);
		let moved = moveItem(progress, id, to);
		if (isFailure(moved)) {
			this.#answer(to === "chest" ? "full" : "bagFull", false);
			return;
		}
		let name = itemName(t, moved.data);
		let { items } = progress[from];
		this.says = () => t(`belongings.chest.${to === "chest" ? "stored" : "taken"}`, { item: name });
		this.#keep(items[Math.min(index, items.length - 1)]?.id ?? null);
	}

	/** Moves everything that fits to one side. */
	moveAll(to: Store): void {
		let { progress } = this.#play.engine;
		let from: Store = to === "bag" ? "chest" : "bag";
		let items = [...progress[from].items];
		let moved = items.filter(({ id }) => !isFailure(moveItem(progress, id, to)));
		if (items.length === 0) this.#answer(from === "bag" ? "noneCarried" : "noneStored", false);
		else if (moved.length === 0) this.#answer(to === "chest" ? "full" : "bagFull", false);
		else this.#answer(to === "chest" ? "storedAll" : "takenAll", true);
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

	/** Sounds and keeps a change, and moves the pointer when it says where. */
	#keep(id?: string | null): void {
		this.#play.sounds.play("equip", 0.4);
		this.#play.playthrough.save();
		void this.#play.update().then(() => {
			if (id !== undefined) pointAt(id);
		});
	}
}
