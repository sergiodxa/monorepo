/**
 * The way in and out of a playthrough: the title with the one played last getting ready behind it, the
 * character created for a new one, and going back to the title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Look } from "~/app/services/game/look";
import type { Facing } from "~/app/services/game/types";
import type { Wardrobe } from "~/resources/art/artwork";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { newProgress } from "~/app/services/game/start";
import { createWardrobe } from "~/resources/art/artwork";

import type { Play } from "./play";
import type { Slot } from "./slots";

import { GAMES_ID } from "./games";
import { LESSONS } from "./lessons";
import { randomLook } from "./random-look";
import { STYLES_ID, TITLE_ID } from "./screen";
import { isOpenable, lastSlot, rememberSlot } from "./slots";

/** The dialog that creates a character. */
export const CREATION_ID = "character-creation";

/** A character being created. */
interface Draft {
	look: Look;
	wardrobe: Wardrobe;
	/** The side the player turned them to, or null while they turn on their own. */
	facing: Facing | null;
	/** The looks that random ones took the place of, the last one at the end. */
	past: ReadonlyArray<Look>;
}

/** The entrance of one page. */
export class Entrance {
	/** The character being created, apart from the saved one until the player begins. */
	draft: Draft | null = null;
	#play: Play;

	/** Leads to the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Shows the title, with the playthrough played last as it was when it was saved behind it. */
	async showTitle(): Promise<void> {
		await this.reload();
		await this.#play.update();
		this.#play.screens.show(TITLE_ID);
	}

	/** Plays the game of a place, answering whether there still is one in it. */
	async resume(slot: Slot): Promise<boolean> {
		await this.#play.games.refresh();
		if (!this.#open(slot)) return false;
		this.enter();
		return true;
	}

	/**
	 * Leaves the title for the game, which makes it and this build the ones played last. One with no god yet
	 * goes on to their choice, which is over the title before that goes, so the game never shows between.
	 */
	enter(): void {
		let { notices, playthrough, run, settings, sounds, version } = this.#play;
		version.play();
		rememberSlot(playthrough.slot);
		run.last = playthrough.engine.seed;
		if (playthrough.engine.progress.god === null) void this.#chooseStyle();
		else this.#closeTitle();
		if (sounds.blocked && !settings.isSilenced) notices.say(() => this.#play.silentText);
	}

	/** Takes the title and what it opened from the page. */
	#closeTitle(): void {
		this.#play.screens.close(GAMES_ID);
		this.#play.screens.close(TITLE_ID);
	}

	/** Goes from the title to the choice of a way to fight. */
	async #chooseStyle(): Promise<void> {
		await this.#play.screens.open(STYLES_ID);
		this.#closeTitle();
	}

	/**
	 * Draws a character to begin with, answering whether there is a new one to show. The saved
	 * playthroughs stay until the player begins.
	 */
	async prepare(): Promise<boolean> {
		if (this.draft !== null) return false;
		let dressed = await wrap(() => createWardrobe(DEFAULT_LOOK));
		if (isFailure(dressed) || this.draft !== null) return false;
		this.draft = { look: DEFAULT_LOOK, wardrobe: dressed.data, facing: null, past: [] };
		await this.#play.update();
		return true;
	}

	/** Gives the character being created another look. */
	async change(look: Look): Promise<void> {
		if (this.draft === null || look === this.draft.look) return;
		this.draft = { ...this.draft, look };
		let wardrobe = await this.#play.dresser.dress(() => createWardrobe(look));
		if (wardrobe === null || this.draft === null) return;
		this.draft = { ...this.draft, look, wardrobe };
		void this.#play.update();
	}

	/** Gives them a look drawn at random, keeping the one they had to go back to it. */
	async shuffle(): Promise<void> {
		if (this.draft === null) return;
		let { look, past } = this.draft;
		this.draft = { ...this.draft, past: [...past, look] };
		await this.change(randomLook());
	}

	/** Goes back to the look they had before the last random one, if there was any. */
	async restore(): Promise<void> {
		let look = this.draft?.past.at(-1);
		if (this.draft === null || look === undefined) return;
		this.draft = { ...this.draft, past: this.draft.past.slice(0, -1) };
		await this.change(look);
	}

	/** Turns them to a side, where they stay. */
	turn(facing: Facing): void {
		if (this.draft === null) return;
		this.draft = { ...this.draft, facing };
		void this.#play.update();
	}

	/** Forgets the character being created. */
	forget(): void {
		this.draft = null;
		void this.#play.update();
	}

	/**
	 * Begins with the character just created, in the place chosen for them. When other tabs filled every
	 * place meanwhile, it asks which game to replace.
	 */
	async begin(): Promise<void> {
		if (this.draft === null) return;
		let { look } = this.draft;
		this.draft = null;
		let { games, playthrough, run, settings } = this.#play;
		let slot = await games.claim();
		if (slot === null) {
			run.forget();
			await games.startNew();
			return;
		}
		let { seed, skips, world } = await run.create();
		settings.remember(skips ? LESSONS : settings.teacher.learned);
		playthrough.slot = slot;
		this.#play.openPlaythrough(new Game(seed, newProgress({ world })), look);
		playthrough.save();
		this.enter();
	}

	/** Leaves the playthrough, which goes back to how it was saved, for the title. */
	leave(): void {
		this.#play.notices.clear();
		void this.showTitle();
	}

	/** Gets the playthrough to continue ready, or leaves none when no place has one. */
	async reload(): Promise<void> {
		let { games, playthrough } = this.#play;
		await games.refresh();
		let next = games.nextFrom(playthrough.hasSave ? playthrough.slot : lastSlot());
		if (next === null) playthrough.hasSave = false;
		else this.#open(next);
	}

	/**
	 * Opens the playthrough of a place, answering whether it has one. The one already open that the browser
	 * could not keep goes on as it is, and a player past their first day already knows the controls.
	 */
	#open(slot: Slot): boolean {
		let { games, playthrough, settings } = this.#play;
		let saved = games.at(slot);
		if (!isOpenable(saved)) return false;
		if (saved.progress === playthrough.engine.progress) return true;
		playthrough.slot = slot;
		playthrough.hasSave = true;
		playthrough.hasTrip = saved.trip !== null;
		if (settings.options.learned === undefined && saved.progress.day > 1)
			settings.remember(LESSONS);
		let { look, progress, seed, trip } = saved;
		this.#play.openPlaythrough(new Game(seed, progress, { trip }), look);
		return true;
	}
}
