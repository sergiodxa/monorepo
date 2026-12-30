/**
 * The games of this browser as the title shows them: which places are taken and by whom, where a new game
 * goes, the questions before one is replaced or deleted, and the copies that go to a file and come back
 * from one. Nothing is lost here without a yes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Picture } from "~/resources/art/sprite";

import { createWardrobe } from "~/resources/art/artwork";

import type { FiledGame, Unusable } from "./game-file";
import type { Play } from "./play";
import type { Kept, Slot } from "./slots";

import { CREATION_ID } from "./entrance";
import { pointTo, settleFocus } from "./focus";
import { fromFile, handOver, toFile } from "./game-file";
import { outfitOf } from "./outfit";
import { eraseSlot, isOpenable, nameOf, readSlot, SLOTS, writeSlot } from "./slots";

/** The list of the games. */
export const GAMES_ID = "games-menu";

/** The question before a new game takes the place of another one. */
export const REPLACE_ID = "replace-game";

/** The question before a game is deleted. */
export const DELETE_ID = "delete-game";

/** The question before a game out of a file takes the place of another one. */
export const PLACE_ID = "place-game";

/**
 * What choosing a place of the list does: play its game, replace it with a new one, copy it to a file, or
 * leave there the game of a file.
 */
export type Purpose = "play" | "replace" | "copy" | "place";

/**
 * What the list tells: why a file cannot be taken, how the last copy went, or that the browser wants
 * another kind of press to open its files.
 */
export type GamesNews = Unusable | "copied" | "placed" | "full" | "press";

/** One place of the list. */
export interface Place {
	slot: Slot;
	kept: Kept;
}

/** The games of one page. */
export class Games {
	/** Every place, as it was the last time it was read. */
	places: ReadonlyArray<Place> = SLOTS.map((slot) => ({ slot, kept: null }));
	/** What the player is choosing a place for. */
	purpose: Purpose = "play";
	/** What the list has to tell, or null for nothing. */
	news: GamesNews | null = null;
	/** The game of the file the player picked, which waits for its place. */
	#filed: FiledGame | null = null;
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
		this.#turnTo("play");
		await this.#show();
	}

	/** Has the list serve for something else, with nothing told yet. */
	#turnTo(purpose: Purpose, news: GamesNews | null = null): void {
		this.purpose = purpose;
		this.news = news;
		if (purpose !== "place") this.#filed = null;
	}

	/** Goes back from choosing a game to copy or a place for one, answering whether that is what the list was for. */
	stepBack(): boolean {
		if (this.purpose !== "copy" && this.purpose !== "place") return false;
		let from = this.purpose;
		this.#turnTo("play");
		void this.#play.update().then(() => pointTo(`button[value="${from}-game"]`));
		return true;
	}

	/** Tells something in the list, with a sound for what went wrong. */
	#tell(news: GamesNews): void {
		this.news = news;
		if (news !== "copied" && news !== "placed") this.#play.sounds.play("refuse", 0.4);
		void this.#play.update();
	}

	/** Has the player choose the game to copy, or copies the only one there is. */
	async copy(): Promise<void> {
		let kept = this.places.filter(({ kept }) => isOpenable(kept));
		if (kept.length === 1) {
			await this.#copyFrom(kept[0]!.slot);
			return;
		}
		this.#turnTo("copy");
		await this.#play.update();
		pointTo(`button[data-place="${kept[0]?.slot ?? SLOTS[0]}"]`);
	}

	/** Hands the game of a place to the player as a file, and says so once it left. */
	async #copyFrom(slot: Slot): Promise<void> {
		let kept = this.at(slot);
		if (!isOpenable(kept)) return;
		let { input, keeping } = this.#play;
		void keeping.ask();
		if (!(await handOver(toFile(kept), input.device === "touch"))) return;
		let wasChoosing = this.purpose === "copy";
		this.#turnTo("play", "copied");
		await this.#play.update();
		if (wasChoosing) pointTo('button[value="copy-game"]');
	}

	/**
	 * Opens the files of the device through a field of the page, or says how to when the browser only does it for
	 * a key, a click or a finger.
	 */
	openFiles(field: HTMLInputElement | null): void {
		if (navigator.userActivation?.isActive === false) this.#tell("press");
		else field?.click();
	}

	/** Reads the file the player picked, and asks for a place for its game when it has one that can be taken. */
	async take(file: Blob): Promise<void> {
		let filed = await fromFile(file);
		if (typeof filed === "string") {
			this.#tell(filed);
			return;
		}
		await this.refresh();
		this.#turnTo("place");
		this.#filed = filed;
		await this.#play.update();
		let name = nameOf(filed.game);
		let same = this.places.find(({ kept }) => isOpenable(kept) && nameOf(kept) === name);
		let free = this.places.find(({ kept }) => kept === null);
		pointTo(`button[data-place="${(same ?? free)?.slot ?? SLOTS[0]}"]`);
	}

	/**
	 * Leaves the game of the file in the place asked about, as long as it still has what the player saw there.
	 * The title goes on with it.
	 */
	async place(): Promise<void> {
		let { entrance, keeping, playthrough, screens } = this.#play;
		let [filed, slot] = [this.#filed, this.asked];
		let name = nameOf(this.at(slot));
		screens.close(PLACE_ID);
		await this.refresh();
		if (filed === null) return;
		if (nameOf(this.at(slot)) !== name) {
			void this.#play.update();
			return;
		}
		if (!writeSlot(slot, filed.stored)) {
			this.#tell("full");
			return;
		}
		void keeping.ask();
		playthrough.slot = slot;
		playthrough.hasSave = true;
		this.#turnTo("play", "placed");
		await entrance.reload();
		await this.#show();
		pointTo(`button[data-place="${slot}"]`);
	}

	/** Begins a new game in the first free place, or asks which game it replaces when there is none. */
	async startNew(): Promise<void> {
		await this.refresh();
		let free = this.places.find(({ kept }) => kept === null);
		if (free !== undefined) {
			await this.#create(free.slot);
			return;
		}
		this.#turnTo("replace");
		await this.#show();
	}

	/**
	 * Takes a place of the list for whatever the player is choosing one: by itself it plays its game, or begins
	 * one where there is none. A game that would be lost is asked about first, and one from a later version is
	 * never offered to be lost.
	 */
	async pick(slot: Slot): Promise<void> {
		let kept = this.at(slot);
		if (this.purpose === "copy") {
			await this.#copyFrom(slot);
			return;
		}
		if (kept === "newer") return;
		if (this.purpose === "place") {
			this.asked = slot;
			await (kept === null ? this.place() : this.#ask(slot, PLACE_ID));
			return;
		}
		if (kept === null) await this.#create(slot);
		else if (this.purpose === "replace" || kept === "broken") await this.#ask(slot, REPLACE_ID);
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
