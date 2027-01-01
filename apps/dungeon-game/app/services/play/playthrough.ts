/**
 * The playthrough on the page: its rules running, the drawings made for it, and the copy of it the
 * browser keeps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Look } from "~/app/services/game/look";
import type { Artwork, HeroPictures, Wardrobe } from "~/resources/art/artwork";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { SAVE_VERSION } from "~/app/services/game/save";
import { createArtwork, createWardrobe } from "~/resources/art/artwork";

import type { KeptGame, Slot } from "./slots";

import { frontMenu } from "./focus";
import { isAlive } from "./graveyard";
import { outfitOf } from "./outfit";
import { eraseSlot, isOpenable, readSlot, writeSlot } from "./slots";
import { runningBuild } from "./version";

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
	/** The place it is saved in, which nothing else writes while it is open. */
	slot: Slot = 1;
	/** Whether there is a playthrough to continue. */
	hasSave = false;
	/** Whether the last save was made in the middle of a trip, which leaving the game goes back to. */
	hasTrip = false;
	/** Whether the browser refused the last save, so what is played since the one before it is not kept. */
	isRefused = false;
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
	 * The last drawings stay until the new ones are ready, and only a menu shows them on the page, so a
	 * fight goes on without the page being put together again.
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
		if (frontMenu() !== null) void this.#page.update();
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
			this.#paintAhead();
		}
		void this.#page.update();
	}

	/** Asks for the stratum of a trip that goes on, so its floor is painted by the time the title is left. */
	#paintAhead(): void {
		let { floor, room } = this.engine;
		if (room.world !== undefined) this.artwork?.stratumOf(room.world, floor);
	}

	/**
	 * Writes the playthrough with its build and the trip in progress on a floor, answering whether the browser
	 * kept it. One that cannot be saved now leaves the save before it, and one whose only life ended stays
	 * erased.
	 */
	save(): boolean {
		let { engine, look } = this;
		let { progress, seed } = engine;
		if (engine.unsavable !== null || !isAlive(progress.world)) return false;
		let trip = engine.describeTrip();
		let build = runningBuild() ?? undefined;
		let stored = JSON.stringify({ version: SAVE_VERSION, build, seed, look, progress, trip });
		let isKept = writeSlot(this.slot, stored);
		this.hasSave = true;
		this.isRefused = !isKept;
		if (isKept) this.hasTrip = trip !== null;
		return isKept;
	}

	/**
	 * The playthrough open on this page as a save, for a browser that keeps nothing or lost it, or null
	 * when there is none to go on with.
	 */
	get unkept(): KeptGame | null {
		let { engine, hasSave, look } = this;
		let { progress, seed } = engine;
		if (!hasSave || !isAlive(progress.world)) return null;
		return { seed, look, progress, trip: null };
	}

	/** Erases the playthrough from its place, leaving the others as they are. */
	erase(): void {
		eraseSlot(this.slot);
		this.hasSave = false;
		this.hasTrip = false;
	}

	/** The playthrough its place keeps, or null when there is none it can read or its only life ended. */
	async stored(): Promise<KeptGame | null> {
		let kept = await readSlot(this.slot);
		return isOpenable(kept) ? kept : null;
	}
}
