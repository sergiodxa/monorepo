/**
 * The showcase of the Collection at home under way: taking a piece to the bag, putting back the ones that
 * belong in it, and holding one. A piece that stays where it was says why.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Collection } from "~/app/services/game/collection";
import type { SetMember } from "~/app/services/game/sets/kinds";
import type { Hand, Item, Progress } from "~/app/services/game/types";

import { collectionOf, isCollected } from "~/app/services/game/collection";
import { moveItem } from "~/app/services/game/inventory";

import type { Play } from "./play";

import { pointAt, settleFocus } from "./focus";
import { itemName } from "./items";
import { setsBegun } from "./set-book";
import { holdItem } from "./stash";

/** What starts the id of the empty place of a piece of a set. The rest of it is the piece. */
const PLACE = "place:";

/** The id of the empty place of a piece of a set, for the pointer to stop at. */
export function placeId(piece: SetMember): string {
	return PLACE + piece;
}

/**
 * The Collection as its window shows it, with a place for every piece of the sets begun. The pieces of the bag that
 * belong in it are in their place too, and each keeps it when it goes in or out.
 */
export function collectionIn(progress: Progress): Collection {
	let items = [...progress.chest.items, ...progress.bag.items];
	items.sort((one, other) => one.id.localeCompare(other.id));
	return collectionOf(items, setsBegun(progress));
}

/** Whether a piece the window shows is still in the bag, on its way into its place. */
export function isComing({ bag }: Progress, { id }: Item): boolean {
	return bag.items.some((item) => item.id === id);
}

/** The showcase of one page. */
export class Showcase {
	/** What just happened, written each time it is shown so it follows a change of language. */
	says: () => string = () => "";
	readonly #play: Play;

	/** Opens the showcase of the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Steps up to the glass. */
	open(): void {
		let { engine, t } = this.#play;
		let isCarrying = engine.progress.bag.items.some(isCollected);
		this.says = () => t(`belongings.collection.${isCarrying ? "carrying" : "greeting"}`);
	}

	/** Steps away, and lets the game go on. */
	leave(): void {
		this.#play.engine.closeCollection();
		void this.#play.update();
	}

	/** Takes a piece to the bag, or puts in one of the bag. The place of a piece that is somewhere else has nothing to give. */
	use(id: string): void {
		let { engine, sounds, t } = this.#play;
		let { progress } = engine;
		if (id.startsWith(PLACE)) {
			sounds.play("refuse", 0.4);
			return;
		}
		let isIn = progress.chest.items.some((item) => item.id === id);
		let moved = moveItem(progress, id, isIn ? "bag" : "chest");
		if (isFailure(moved)) {
			this.#refuse(() => t("belongings.chest.bagFull"));
			return;
		}
		let item = moved.data;
		this.#keep(() => {
			let name = itemName(t, item);
			if (isIn) return t("belongings.chest.taken", { item: name });
			return t("belongings.collection.stored", { item: name });
		}, id);
	}

	/** Holds a piece in a hand. What comes off goes where the piece was. */
	hold(id: string, hand: Hand): void {
		let held = holdItem(this.#play, id, hand);
		if (held === null) return;
		if (held.did) this.#keep(held.says);
		else {
			this.says = held.says;
			void this.#play.update();
		}
	}

	/** Puts in every piece of the bag that belongs here. */
	storeAll(): void {
		let { engine, t } = this.#play;
		let { progress } = engine;
		let carried = progress.bag.items.filter(isCollected);
		if (carried.length === 0) {
			this.#refuse(() => t("belongings.collection.noneCarried"));
			return;
		}
		for (let { id } of carried) moveItem(progress, id, "chest");
		this.#keep(() => t("belongings.collection.allIn"));
	}

	/** Says why nothing changed. */
	#refuse(says: () => string): void {
		this.says = says;
		this.#play.sounds.play("refuse", 0.4);
		void this.#play.update();
	}

	/** Says, sounds and saves a change, with the pointer on the piece when it is still in the window. */
	#keep(says: () => string, id: string | null = null): void {
		this.says = says;
		this.#play.sounds.play("equip", 0.4);
		this.#play.playthrough.save();
		void this.#play.update().then(() => {
			if (id !== null) pointAt(id);
			settleFocus('button[value="collect-all"]');
		});
	}
}
