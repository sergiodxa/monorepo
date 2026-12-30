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
import type { Hand, Progress } from "~/app/services/game/types";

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

/** The Collection as its window shows it, with a place for every piece of the sets begun. */
export function collectionIn(progress: Progress): Collection {
	return collectionOf(progress.chest.items, setsBegun(progress));
}

/** The ids of everything the pointer stops at, in the order it is shown. */
function stopsIn(progress: Progress): string[] {
	let { groups, sets } = collectionIn(progress);
	return [
		...sets
			.flatMap(({ places }) => places)
			.flatMap(({ items, piece }) =>
				items.length === 0 ? [placeId(piece)] : items.map(({ id }) => id),
			),
		...groups.flatMap(({ items }) => items.map(({ id }) => id)),
	];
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
		this.says = () => this.#play.t("belongings.collection.greeting");
	}

	/** Steps away, and lets the game go on. */
	leave(): void {
		this.#play.engine.closeCollection();
		void this.#play.update();
	}

	/** Takes a piece to the bag, or fills an empty place with the piece of the bag that goes in it. */
	use(id: string): void {
		if (id.startsWith(PLACE)) this.#fill(id);
		else this.#take(id);
	}

	/** Holds a piece in a hand. What comes off goes home with the rest. */
	hold(id: string, hand: Hand): void {
		let index = this.#indexOf(id);
		let held = holdItem(this.#play, id, hand);
		if (held === null) return;
		if (held.did) this.#keep(held.says, index);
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

	/** Takes a piece to the bag; with no room there it stays, and says so. */
	#take(id: string): void {
		let { engine, t } = this.#play;
		let index = this.#indexOf(id);
		let moved = moveItem(engine.progress, id, "bag");
		if (isFailure(moved)) {
			this.#refuse(() => t("belongings.chest.bagFull"));
			return;
		}
		let name = itemName(t, moved.data);
		this.#keep(() => t("belongings.chest.taken", { item: name }), index);
	}

	/** Fills the empty place of a piece the character carries. Any other place says nothing new. */
	#fill(place: string): void {
		let { engine, sounds, t } = this.#play;
		let { progress } = engine;
		let item = progress.bag.items
			.filter(isCollected)
			.find(({ unique }) => unique !== null && place === PLACE + unique);
		if (item === undefined) {
			sounds.play("refuse", 0.4);
			return;
		}
		let index = this.#indexOf(place);
		moveItem(progress, item.id, "chest");
		let name = itemName(t, item);
		this.#keep(() => t("belongings.collection.stored", { item: name }), index);
	}

	/** Where something is along the shelves. */
	#indexOf(id: string): number {
		return stopsIn(this.#play.engine.progress).indexOf(id);
	}

	/** Says why nothing changed. */
	#refuse(says: () => string): void {
		this.says = says;
		this.#play.sounds.play("refuse", 0.4);
		void this.#play.update();
	}

	/** Says, sounds and saves a change, with the pointer on what is now in the place of what moved, or the last thing before it. */
	#keep(says: () => string, index?: number): void {
		this.says = says;
		this.#play.sounds.play("equip", 0.4);
		this.#play.playthrough.save();
		void this.#play.update().then(() => {
			let stops = stopsIn(this.#play.engine.progress);
			if (index !== undefined) pointAt(stops[Math.min(index, stops.length - 1)] ?? null);
			settleFocus('button[value="collect-all"]');
		});
	}
}
