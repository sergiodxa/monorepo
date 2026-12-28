/**
 * The games of this browser as the title shows them: which places are taken and by whom, where a new game
 * goes, and the questions before one is replaced or deleted. Nothing is lost here without a yes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Picture } from "~/resources/art/sprite";

import { createWardrobe } from "~/resources/art/artwork";

import type { Play } from "./play";
import type { Kept, Slot } from "./slots";

import { CREATION_ID } from "./entrance";
import { settleFocus } from "./focus";
import { outfitOf } from "./outfit";
import { eraseSlot, isOpenable, nameOf, readSlot, SLOTS } from "./slots";

/** The list of the games. */
export const GAMES_ID = "games-menu";

/** The question before a new game takes the place of another one. */
export const REPLACE_ID = "replace-game";

/** The question before a game is deleted. */
export const DELETE_ID = "delete-game";

/** One place of the list. */
export interface Place {
	slot: Slot;
	kept: Kept;
}

/** The games of one page. */
export class Games {
	/** Every place, as it was the last time it was read. */
	places: ReadonlyArray<Place> = SLOTS.map((slot) => ({ slot, kept: null }));
	/** Whether the player is choosing which game a new one replaces, because every place is taken. */
	isReplacing = false;
	/** The place the question in front is about. */
	asked: Slot = SLOTS[0];
	/** Where the new game goes, and what the player saw there when they chose it. */
	#target: { slot: Slot; name: string | null } | null = null;
	/** Each character from the front, with what they were drawn from. */
	#portraits = new Map<Slot, { from: string; picture: Picture }>();
	#play: Play;

	/** Looks after the games of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Whether any place is taken, which is when there is a list to see. */
	get hasAny(): boolean {
		return this.places.some(({ kept }) => kept !== null);
	}

	/** What a place holds. */
	at(slot: Slot): Kept {
		return this.places.find((place) => place.slot === slot)?.kept ?? null;
	}

	/** The character of a place from the front, or null until they are drawn. */
	portraitOf(slot: Slot): Picture | null {
		return this.#portraits.get(slot)?.picture ?? null;
	}

	/** The game to continue: the one of a place, or the first there is when that one has none. */
	nextFrom(slot: Slot): Slot | null {
		let found = this.places.filter(({ kept }) => isOpenable(kept));
		return (found.find((place) => place.slot === slot) ?? found[0])?.slot ?? null;
	}

	/** Reads every place again, since another tab may have changed them. */
	async refresh(): Promise<void> {
		let { playthrough } = this.#play;
		this.places = await Promise.all(
			SLOTS.map(async (slot) => {
				let kept = await readSlot(slot);
				let isOpen = kept === null && slot === playthrough.slot;
				return { slot, kept: isOpen ? playthrough.unkept : kept };
			}),
		);
	}

	/** Opens the list to play, begin or delete a game. */
	async see(): Promise<void> {
		await this.refresh();
		this.isReplacing = false;
		await this.#show();
	}

	/** Begins a new game in the first free place, or asks which game it replaces when there is none. */
	async startNew(): Promise<void> {
		await this.refresh();
		let free = this.places.find(({ kept }) => kept === null);
		if (free !== undefined) {
			await this.#create(free.slot);
			return;
		}
		this.isReplacing = true;
		await this.#show();
	}

	/**
	 * Takes a place of the list: plays its game, or begins one where there is none. A game that would be
	 * lost is asked about first, and one from a later version is never offered to be lost.
	 */
	async pick(slot: Slot): Promise<void> {
		let kept = this.at(slot);
		if (kept === "newer") return;
		if (kept === null) await this.#create(slot);
		else if (this.isReplacing || kept === "broken") await this.#ask(slot, REPLACE_ID);
		else if (!(await this.#play.entrance.resume(slot))) void this.#play.update();
	}

	/** Asks before deleting the game of a place. */
	askDelete(slot: Slot): Promise<void> {
		return this.#ask(slot, DELETE_ID);
	}

	/** Takes the yes to replace a game, which stays until the new character begins. */
	async replace(): Promise<void> {
		this.#play.screens.close(REPLACE_ID);
		await this.#create(this.asked);
	}

	/**
	 * Takes the yes to delete a game, as long as its place still has the game asked about. The title goes
	 * on with another one, and the list closes once there is nothing in it.
	 */
	async delete(): Promise<void> {
		let { entrance, playthrough, screens } = this.#play;
		let slot = this.asked;
		let name = nameOf(this.at(slot));
		screens.close(DELETE_ID);
		await this.refresh();
		if (name !== null && nameOf(this.at(slot)) === name) {
			if (slot === playthrough.slot) playthrough.erase();
			else eraseSlot(slot);
			await (playthrough.hasSave ? this.refresh() : entrance.reload());
		}
		await this.#play.update();
		if (!this.hasAny) screens.close(GAMES_ID);
		settleFocus(`button[data-place="${slot}"]`);
	}

	/**
	 * The place where the new game may be written now: the one chosen while it is as the player saw it,
	 * another free one when it changed meanwhile, or null when every place has a game nobody agreed to lose.
	 */
	async claim(): Promise<Slot | null> {
		let target = this.#target;
		this.#target = null;
		await this.refresh();
		if (target !== null && nameOf(this.at(target.slot)) === target.name) return target.slot;
		return this.places.find(({ kept }) => kept === null)?.slot ?? null;
	}

	/** Makes a character for a place. */
	async #create(slot: Slot): Promise<void> {
		this.#target = { slot, name: nameOf(this.at(slot)) };
		let { entrance, screens } = this.#play;
		if (await entrance.prepare()) await screens.open(CREATION_ID);
	}

	/** Opens a question about a place. */
	async #ask(slot: Slot, id: string): Promise<void> {
		this.asked = slot;
		await this.#play.update();
		this.#play.screens.show(id);
	}

	/** Opens the list, whose characters arrive as they are drawn. */
	async #show(): Promise<void> {
		await this.#play.screens.open(GAMES_ID);
		await Promise.all(this.places.map((place) => this.#draw(place)));
	}

	/** Draws the character of a place, unless they already look like that. */
	async #draw({ kept, slot }: Place): Promise<void> {
		if (!isOpenable(kept)) return;
		let { look, progress } = kept;
		let outfit = outfitOf(progress.gear);
		let from = JSON.stringify([look, outfit]);
		if (this.#portraits.get(slot)?.from === from) return;
		let drawn = await wrap(() => createWardrobe(look, outfit));
		if (isFailure(drawn)) return;
		let { armored, bare } = drawn.data;
		let picture = (progress.gear.body === null ? bare : armored).walk.down[0];
		if (picture !== undefined) this.#portraits.set(slot, { from, picture });
		void this.#play.update();
	}
}
