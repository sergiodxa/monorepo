/**
 * The playthrough on the page: its rules running, the drawings made for it, and the copy of it the
 * browser keeps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, wrap } from "@sdxc/result";

import type { Look } from "~/app/services/game/look";
import type { Save } from "~/app/services/game/save";
import type { Artwork, HeroPictures, Wardrobe } from "~/resources/art/artwork";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { readSave, SAVE_VERSION } from "~/app/services/game/save";
import { createArtwork, createWardrobe } from "~/resources/art/artwork";

import { isAlive } from "./graveyard";
import { outfitOf } from "./outfit";

/** Where the browser keeps the playthrough. */
const SAVE_KEY = "dungeon-game:save";

/** The part of the page it needs: to render, and to know when it is gone. */
export interface Page {
	readonly signal: AbortSignal;
	update(): Promise<unknown>;
}

/** The playthrough of one page, which changes when another one is opened. */
export class Playthrough {
	engine = new Game(1);
	look: Look = DEFAULT_LOOK;
	artwork: Artwork | null = null;
	wardrobe: Wardrobe | null = null;
	status: "loading" | "playing" | "failed" = "loading";
	/** Whether the browser keeps a playthrough to continue. */
	hasSave = false;
	/** What the character was last drawn wearing. */
	#worn = "";
	#page: Page;

	/** Renders on a page. */
	constructor(page: Page) {
		this.#page = page;
	}

	/** The character as the armor worn leaves them, or null until they are drawn. */
	get pictures(): HeroPictures | null {
		return this.picturesOf(this.wardrobe);
	}

	/** The pictures of a wardrobe for the armor worn now. */
	picturesOf(from: Wardrobe | null): HeroPictures | null {
		return (this.engine.progress.gear.body === null ? from?.bare : from?.armored) ?? null;
	}

	/** Draws the character in the armor of the playthrough. */
	dress(as: Look): Promise<Wardrobe> {
		return createWardrobe(as, outfitOf(this.engine.progress.gear));
	}

	/**
	 * Draws the character again whenever what it wears changes: a piece put on, taken off or broken.
	 * The last drawings stay until the new ones are ready.
	 */
	async keepDressed(): Promise<void> {
		let { engine, look } = this;
		let worn = JSON.stringify(outfitOf(engine.progress.gear));
		if (this.status !== "playing" || worn === this.#worn) return;
		this.#worn = worn;
		let drawn = await wrap(() => this.dress(look));
		if (isFailure(drawn) || this.#worn !== worn || this.engine !== engine) return;
		if (this.look !== look) return;
		this.wardrobe = drawn.data;
		void this.#page.update();
	}

	/** Opens a playthrough and renders its drawings, keeping the ones already made for its floors. */
	async open(next: Game, look: Look): Promise<void> {
		let known = this.artwork !== null && this.engine.seed === next.seed ? this.artwork : null;
		this.engine = next;
		this.look = look;
		this.status = "loading";
		void this.#page.update();
		let drawn = await wrap(() =>
			Promise.all([known ?? createArtwork(next.seed), this.dress(look)]),
		);
		if (this.#page.signal.aborted || this.engine !== next) return;
		if (isFailure(drawn)) this.status = "failed";
		else {
			[this.artwork, this.wardrobe] = drawn.data;
			this.#worn = JSON.stringify(outfitOf(next.progress.gear));
			this.status = "playing";
		}
		void this.#page.update();
	}

	/**
	 * Writes the playthrough. A browser that keeps nothing leaves it lasting as long as the page, and
	 * one whose only life ended, here or in another tab, stays erased.
	 */
	save(): void {
		let { progress, seed } = this.engine;
		if (!isAlive(progress.world)) return;
		let stored = JSON.stringify({ version: SAVE_VERSION, seed, look: this.look, progress });
		wrap(() => localStorage.setItem(SAVE_KEY, stored));
		this.hasSave = true;
	}

	/** Erases the playthrough the browser keeps. */
	erase(): void {
		wrap(() => localStorage.removeItem(SAVE_KEY));
		this.hasSave = false;
	}

	/** The playthrough the browser keeps, or null when there is none it can read or its only life ended. */
	async stored(): Promise<Save | null> {
		let kept = wrap(() => localStorage.getItem(SAVE_KEY));
		if (isFailure(kept) || kept.data === null) return null;
		let saved = await readSave(kept.data);
		return isSuccess(saved) && isAlive(saved.data.progress.world) ? saved.data : null;
	}
}
