/**
 * The games of this browser as the title shows them: every one the browser keeps, whether another fits,
 * the question before one is deleted, and the copies that go to a file and come back from one. Nothing is lost
 * here without a yes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FiledGame, Unusable } from "./game-file";
import type { Play } from "./play";
import type { Kept, Slot } from "./slots";

import { START_ID } from "./entrance";
import { settleFocus } from "./focus";
import { fromFile, handOver, toFile } from "./game-file";
import {
	eraseSlot,
	hasRoom,
	isOpenable,
	lastSlot,
	nameOf,
	readSlot,
	takenSlots,
	writeSlot,
} from "./slots";

/** The list of the games. */
export const GAMES_ID = "games-menu";

/** The window that takes games to files and brings them from files. */
export const FILES_ID = "game-files";

/** The question before a game is deleted. */
export const DELETE_ID = "delete-game";

/** The question before a game out of a file takes the place of the same one, as the browser has it. */
export const PLACE_ID = "place-game";

/** What choosing a game of the list does: play it, or copy it to a file. */
export type Purpose = "play" | "copy";

/**
 * What the window of the files tells: why a file cannot be taken, how the last copy went, or that the browser wants
 * another kind of press to open its files.
 */
export type GamesNews = Unusable | "copied" | "placed" | "full" | "press";

/** One game of the list, or what is where a game should be. */
export interface Place {
	slot: Slot;
	kept: Exclude<Kept, null>;
}

/** The games of one page. */
export class Games {
	/** Every place with something in it, by its number, as it was the last time it was read. */
	places: ReadonlyArray<Place> = [];
	/** What the player is choosing a game for. */
	purpose: Purpose = "play";
	/** Whether the player asked for a new game and the browser has no room for it. */
	isFull = false;
	/** What there is to tell about the files, or null for nothing. */
	news: GamesNews | null = null;
	/** The game of the file the player picked, which waits for a yes to take the place of the same one. */
	#filed: FiledGame | null = null;
	/** The place the question in front is about. */
	asked: Slot = 1;
	#play: Play;

	/** Looks after the games of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Whether the browser keeps anything, which is when there is a list to see. */
	get hasAny(): boolean {
		return this.places.length > 0;
	}

	/** The place of the game the title continues, or null when there is none to play. */
	get next(): Slot | null {
		let { hasSave, slot } = this.#play.playthrough;
		return this.nextFrom(hasSave ? slot : lastSlot());
	}

	/**
	 * The games as the player sees them: the one the title continues first, and the rest by their number, so each
	 * is always found where it was.
	 */
	get listed(): ReadonlyArray<Place> {
		let { next } = this;
		let isNext = ({ slot }: Place) => slot === next;
		return [...this.places.filter(isNext), ...this.places.filter((place) => !isNext(place))];
	}

	/** What a place holds. */
	at(slot: Slot): Kept {
		return this.places.find((place) => place.slot === slot)?.kept ?? null;
	}

	/** The game to continue: the one of a place, or the first there is when that one has none. */
	nextFrom(slot: Slot): Slot | null {
		let found = this.places.filter(({ kept }) => isOpenable(kept));
		return (found.find((place) => place.slot === slot) ?? found[0])?.slot ?? null;
	}

	/**
	 * Reads every place again, since another tab may have changed them. The game open on this page counts as one
	 * when the browser keeps nothing or lost it.
	 */
	async refresh(): Promise<void> {
		let { playthrough } = this.#play;
		let slots = [...new Set([...takenSlots(), playthrough.slot])].sort((a, b) => a - b);
		let read = await Promise.all(
			slots.map(async (slot) => {
				let kept = await readSlot(slot);
				let isOpen = kept === null && slot === playthrough.slot;
				return { slot, kept: isOpen ? playthrough.unkept : kept };
			}),
		);
		this.places = read.flatMap(({ kept, slot }) => (kept === null ? [] : { slot, kept }));
	}

	/** Opens the list to play or delete a game, or begin another. */
	async see(): Promise<void> {
		await this.refresh();
		this.#turnTo("play");
		await this.#play.screens.open(GAMES_ID);
	}

	/** Opens the window of the files, with nothing told yet. */
	async seeFiles(): Promise<void> {
		await this.refresh();
		this.#turnTo("play");
		await this.#play.screens.open(FILES_ID);
	}

	/** Has the list serve for something, with nothing told yet. */
	#turnTo(purpose: Purpose, news: GamesNews | null = null): void {
		this.purpose = purpose;
		this.news = news;
		this.isFull = false;
		this.#filed = null;
	}

	/** Leaves the list with nothing chosen. */
	leave(): void {
		this.#turnTo("play", this.news);
		void this.#play.update();
	}

	/** Tells something in the window of the files, with a sound for what went wrong. */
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
		await this.#play.screens.open(GAMES_ID);
	}

	/** Hands the game of a place to the player as a file, and says so once it left. */
	async #copyFrom(slot: Slot): Promise<void> {
		let kept = this.at(slot);
		if (!isOpenable(kept)) return;
		let { input, keeping, screens } = this.#play;
		void keeping.ask();
		if (!(await handOver(toFile(kept), input.device === "touch"))) return;
		screens.close(GAMES_ID);
		this.#turnTo("play", "copied");
		await this.#play.update();
	}

	/**
	 * Opens the files of the device through a field of the page, or says how to when the browser only does it for
	 * a key, a click or a finger.
	 */
	openFiles(field: HTMLInputElement | null): void {
		if (navigator.userActivation?.isActive === false) this.#tell("press");
		else field?.click();
	}

	/**
	 * Reads the file the player picked and keeps its game beside the others. When the same game is already here,
	 * it asks before taking its place.
	 */
	async take(file: Blob): Promise<void> {
		let filed = await fromFile(file);
		if (typeof filed === "string") {
			this.#tell(filed);
			return;
		}
		await this.refresh();
		this.#turnTo("play");
		this.#filed = filed;
		let same = this.places.find(({ kept }) => nameOf(kept) === nameOf(filed.game));
		if (same === undefined) await this.#bring(filed, this.#free);
		else await this.#ask(same.slot, PLACE_ID);
	}

	/**
	 * Takes the yes to put the game of the file in the place of the same one. When another tab left a different
	 * game there meanwhile, that one stays and the file goes beside it.
	 */
	async place(): Promise<void> {
		let [filed, slot] = [this.#filed, this.asked];
		this.#play.screens.close(PLACE_ID);
		if (filed === null) return;
		await this.refresh();
		let isSame = nameOf(this.at(slot)) === nameOf(filed.game);
		await this.#bring(filed, isSame ? slot : this.#free);
	}

	/** Writes the game of a file in a place. The title goes on with it, and the window of the files says how it went. */
	async #bring({ stored }: FiledGame, slot: Slot): Promise<void> {
		let { entrance, keeping, playthrough } = this.#play;
		this.#turnTo("play");
		if (!writeSlot(slot, stored)) {
			this.#tell("full");
			return;
		}
		void keeping.ask();
		playthrough.slot = slot;
		playthrough.hasSave = true;
		this.news = "placed";
		await entrance.reload();
		await this.#play.update();
	}

	/** The first number no game has. */
	get #free(): Slot {
		let slot = 1;
		while (this.at(slot) !== null) slot++;
		return slot;
	}

	/**
	 * Whether another game can begin. A browser with none has nothing to make room with, so it always can, and
	 * the game tells the player when it cannot be saved.
	 */
	get #canBegin(): boolean {
		return !this.hasAny || hasRoom();
	}

	/**
	 * Asks how to begin a new game, beside the others. Without room for it the list opens instead and says so,
	 * before the player makes a character that could not be kept.
	 */
	async startNew(): Promise<void> {
		let { screens, sounds } = this.#play;
		await this.refresh();
		if (this.#canBegin) {
			await screens.open(START_ID);
			return;
		}
		this.#turnTo("play");
		this.isFull = true;
		sounds.play("refuse", 0.4);
		await screens.open(GAMES_ID);
		await this.#play.update();
	}

	/** Takes a game of the list for whatever the player is choosing one. One nobody can read stays as it is. */
	async pick(slot: Slot): Promise<void> {
		let kept = this.at(slot);
		if (!isOpenable(kept)) this.#play.sounds.play("refuse", 0.4);
		else if (this.purpose === "copy") await this.#copyFrom(slot);
		else if (!(await this.#play.entrance.resume(slot))) void this.#play.update();
	}

	/** Asks before deleting the game of a place. */
	askDelete(slot: Slot): Promise<void> {
		return this.#ask(slot, DELETE_ID);
	}

	/**
	 * Takes the yes to delete a game, as long as its place still has the game asked about. The title goes
	 * on with another one, the pointer goes to the one beside it, and the list closes once there is nothing in it.
	 */
	async delete(): Promise<void> {
		let { entrance, playthrough, screens } = this.#play;
		let slot = this.asked;
		let name = nameOf(this.at(slot));
		let index = this.listed.findIndex((place) => place.slot === slot);
		screens.close(DELETE_ID);
		await this.refresh();
		if (name !== null && nameOf(this.at(slot)) === name) {
			if (slot === playthrough.slot) playthrough.erase();
			else eraseSlot(slot);
			await (playthrough.hasSave ? this.refresh() : entrance.reload());
		}
		this.isFull &&= !this.#canBegin;
		await this.#play.update();
		if (!this.hasAny) screens.close(GAMES_ID);
		let beside = this.listed[Math.min(index, this.places.length - 1)];
		settleFocus(`button[data-place="${beside?.slot}"]`);
	}

	/** The place for the new game now, or null when the browser ran out of room since the player asked for it. */
	async claim(): Promise<Slot | null> {
		await this.refresh();
		return this.#canBegin ? this.#free : null;
	}

	/** Opens a question about a place. */
	async #ask(slot: Slot, id: string): Promise<void> {
		this.asked = slot;
		await this.#play.update();
		this.#play.screens.show(id);
	}
}
