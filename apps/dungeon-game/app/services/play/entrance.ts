/**
 * The way in and out of a playthrough: the title with the saved one getting ready behind it, the
 * character created for a new one, and going back to the title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Look } from "~/app/services/game/look";
import type { Wardrobe } from "~/resources/art/artwork";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { newProgress } from "~/app/services/game/start";
import { createWardrobe } from "~/resources/art/artwork";

import type { Play } from "./play";

import { LESSONS } from "./lessons";
import { TITLE_ID } from "./screen";

/** The entrance of one page. */
export class Entrance {
	/** The character being created, apart from the saved one until the player begins. */
	draft: { look: Look; wardrobe: Wardrobe } | null = null;
	#play: Play;

	/** Leads to the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Shows the title, with the saved playthrough as it was when it was saved behind it. */
	async showTitle(): Promise<void> {
		await this.#load();
		await this.#play.update();
		this.#play.screens.show(TITLE_ID);
	}

	/** Leaves the title for the game, which makes this build the one played last. */
	enter(): void {
		let { notices, screens, settings, sounds, version } = this.#play;
		version.play();
		screens.close(TITLE_ID);
		if (sounds.blocked && !settings.isSilenced) notices.say(() => this.#play.silentText);
	}

	/**
	 * Draws a character to begin with, answering whether there is a new one to show. The saved
	 * playthrough stays until the player begins.
	 */
	async prepare(): Promise<boolean> {
		if (this.draft !== null) return false;
		let dressed = await wrap(() => createWardrobe(DEFAULT_LOOK));
		if (isFailure(dressed) || this.draft !== null) return false;
		this.draft = { look: DEFAULT_LOOK, wardrobe: dressed.data };
		await this.#play.update();
		return true;
	}

	/** Gives the character being created another look. */
	async change(look: Look): Promise<void> {
		if (this.draft === null || look === this.draft.look) return;
		this.draft = { ...this.draft, look };
		let wardrobe = await this.#play.dresser.dress(() => createWardrobe(look));
		if (wardrobe === null || this.draft === null) return;
		this.draft = { look, wardrobe };
		void this.#play.update();
	}

	/** Forgets the character being created. */
	forget(): void {
		this.draft = null;
		void this.#play.update();
	}

	/** Begins with the character just created, which takes the place of the saved playthrough. */
	async begin(): Promise<void> {
		if (this.draft === null) return;
		let { look } = this.draft;
		this.draft = null;
		let { notices, playthrough, run, settings } = this.#play;
		let { seed, skips, world } = await run.create();
		settings.remember(skips ? LESSONS : settings.teacher.learned);
		this.#play.openPlaythrough(new Game(seed, newProgress({ world })), look);
		playthrough.save();
		this.enter();
		notices.say(() => settings.t("notices.altars"));
	}

	/** Leaves the playthrough, which goes back to how it was saved, for the title. */
	leave(): void {
		this.#play.notices.clear();
		void this.showTitle();
	}

	/** Opens the saved playthrough. A player past their first day already knows the controls. */
	async #load(): Promise<void> {
		let { playthrough, settings } = this.#play;
		let saved = await playthrough.stored();
		if (saved === null) return;
		playthrough.hasSave = true;
		playthrough.hasTrip = saved.trip !== null;
		if (settings.options.learned === undefined && saved.progress.day > 1)
			settings.remember(LESSONS);
		let { look, progress, seed, trip } = saved;
		this.#play.openPlaythrough(new Game(seed, progress, { trip }), look);
	}
}
