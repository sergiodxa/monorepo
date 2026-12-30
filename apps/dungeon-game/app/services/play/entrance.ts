/**
 * The way in and out of a playthrough: the title with the one played last getting ready behind it, the
 * character created for a new one, and going back to the title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Look } from "~/app/services/game/look";
import type { Facing, GodId } from "~/app/services/game/types";
import type { StandPictures } from "~/resources/art/artwork";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { newProgress } from "~/app/services/game/start";
import { createStand } from "~/resources/art/artwork";

import type { LookPart } from "./look-parts";
import type { Play } from "./play";
import type { Playthrough } from "./playthrough";
import type { Slot } from "./slots";

import { GAMES_ID } from "./games";
import { LESSONS } from "./lessons";
import { isSameLook, pickLook } from "./look-parts";
import { randomLook } from "./random-look";
import { STYLES_ID, TITLE_ID } from "./screen";
import { isOpenable, lastSlot, rememberSlot } from "./slots";

/** The dialog that asks how to begin a new game. */
export const START_ID = "new-game";

/** The dialog that creates a character. */
export const CREATION_ID = "character-creation";

/** A character being created, or having their hair done. */
interface Draft {
	/** The look the player keeps, which the game begins with. */
	look: Look;
	/** The look with the option under the frame in it, while the player has not kept it. */
	tried: Look | null;
	/** The character in the one tried on, or else in the one kept. */
	pictures: StandPictures;
	/** The part of the look the pointer is on in the list, whose options are in sight. */
	part: LookPart;
	/** Whether the pointer is among those options instead of on the list. */
	isOpen: boolean;
	/** The side the player turned them to, or null while they turn on their own. */
	facing: Facing | null;
	/** The looks that random ones took the place of, the last one at the end. */
	past: ReadonlyArray<Look>;
	/** Whether it is the character of the playthrough, in the chair of the barber and in their own clothes. */
	isSeated: boolean;
}

/** The entrance of one page. */
export class Entrance {
	/** The character being created, apart from the saved one until the player begins. */
	draft: Draft | null = null;
	/** Whether the player is at the title and not playing, which is when games can come and go. */
	isOutside = true;
	/** What was open before a quick game, until that one has a god and is worth keeping. */
	#before: Pick<Playthrough, "engine" | "hasSave" | "hasTrip" | "look"> | null = null;
	#play: Play;
	/** The look drawn last, or on its way. */
	#drawn: Look = DEFAULT_LOOK;

	/** Leads to the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Shows the title, with the playthrough played last as it was when it was saved behind it. */
	async showTitle(): Promise<void> {
		this.isOutside = true;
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
		let { games, keeping, notices, playthrough, run, settings, sounds, version } = this.#play;
		version.play();
		if (games.nextFrom(playthrough.slot) === playthrough.slot) void keeping.ask();
		rememberSlot(playthrough.slot);
		run.last = playthrough.engine.seed;
		if (playthrough.engine.progress.god === null) void this.#chooseStyle();
		else this.#closeTitle();
		if (sounds.blocked && !settings.isSilenced) notices.say(() => this.#play.silentText);
	}

	/** Takes the title and what it opened from the page. */
	#closeTitle(): void {
		this.isOutside = false;
		this.#play.screens.close(START_ID);
		this.#play.screens.close(GAMES_ID);
		this.#play.screens.close(TITLE_ID);
	}

	/** Goes from the title to the choice of a god. */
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
		let dressed = await wrap(() => createStand(DEFAULT_LOOK));
		if (isFailure(dressed) || this.draft !== null) return false;
		this.#drawn = DEFAULT_LOOK;
		this.draft = {
			look: DEFAULT_LOOK,
			tried: null,
			pictures: dressed.data,
			part: "hair",
			isOpen: false,
			facing: null,
			past: [],
			isSeated: false,
		};
		await this.#play.update();
		return true;
	}

	/** Gives the character being created another look, in place of whatever was tried on. */
	async change(look: Look): Promise<void> {
		if (this.draft === null) return;
		this.draft = { ...this.draft, look, tried: null };
		await this.#dress();
	}

	/**
	 * Takes the pointer to the list, on one of its parts or on none, which leaves the options of the last one
	 * in sight. What was only tried on is dropped.
	 */
	async point(part: LookPart | null): Promise<void> {
		if (this.draft === null) return;
		this.draft = { ...this.draft, part: part ?? this.draft.part, isOpen: false, tried: null };
		await this.#dress();
	}

	/** Takes the pointer to the options of a part, trying on the one it is on, if it is on any. */
	async tryOn(part: LookPart, value: string | null): Promise<void> {
		if (this.draft === null) return;
		let tried = value === null ? null : pickLook(this.draft.look, part, value);
		this.draft = { ...this.draft, part, isOpen: true, tried };
		await this.#dress();
	}

	/**
	 * Shows the choices at once, and the character in what they wear now as soon as it is drawn, unless it
	 * already is. The look drawn before stays meanwhile.
	 */
	async #dress(): Promise<void> {
		void this.#play.update();
		if (this.draft === null) return;
		let look = this.draft.tried ?? this.draft.look;
		if (isSameLook(look, this.#drawn)) return;
		this.#drawn = look;
		let pictures = await this.#picture(look, this.draft.isSeated);
		if (pictures === null || this.draft === null) return;
		this.draft = { ...this.draft, pictures };
		void this.#play.update();
	}

	/** Draws a look: by itself for somebody new, and in what they wear for the character of the playthrough. */
	async #picture(look: Look, isSeated: boolean): Promise<StandPictures | null> {
		let { dresser, playthrough } = this.#play;
		if (!isSeated) return await dresser.dress(() => createStand(look));
		return playthrough.picturesOf(await dresser.dress(() => playthrough.dress(look)));
	}

	/** Sits the character of the playthrough in the chair of the barber, as they are. */
	sit(): void {
		let { look, pictures } = this.#play.playthrough;
		if (pictures === null) return;
		this.#drawn = look;
		this.draft = {
			look,
			tried: null,
			pictures,
			part: "hair",
			isOpen: false,
			facing: null,
			past: [],
			isSeated: true,
		};
	}

	/** Keeps the hair and the beard just chosen, saves them, and has the game draw them as soon as it can. */
	async keepCut(): Promise<void> {
		if (this.draft === null) return;
		let { look } = this.draft;
		let { dresser, playthrough } = this.#play;
		this.forget();
		if (isSameLook(look, playthrough.look)) return;
		playthrough.look = look;
		playthrough.save();
		let wardrobe = await dresser.dress(() => playthrough.dress(look));
		if (wardrobe === null || playthrough.look !== look) return;
		playthrough.wardrobe = wardrobe;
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

	/** Whether the game on the page is a quick one that waits for its god. */
	get isQuick(): boolean {
		return this.#before !== null;
	}

	/**
	 * Gets a quick game ready, with a character drawn at random in any dungeon, and asks for its god. Nothing is
	 * written until it has one, so leaving keeps every game as it was.
	 */
	async hurry(): Promise<void> {
		if (this.isQuick) return;
		let { playthrough, run } = this.#play;
		let { engine, hasSave, hasTrip, look } = playthrough;
		this.#before = { engine, hasSave, hasTrip, look };
		let { seed, world } = await run.create();
		[playthrough.hasSave, playthrough.hasTrip] = [false, false];
		this.#play.openPlaythrough(new Game(seed, newProgress({ world })), randomLook());
		await this.#chooseStyle();
	}

	/**
	 * Begins the quick game with a god, at the entrance of the dungeon, in the place chosen for it. When other
	 * tabs filled every place meanwhile, it asks which game to replace.
	 */
	async setOut(god: GodId): Promise<void> {
		let { games, playthrough, screens, settings } = this.#play;
		let slot = await games.claim();
		if (!this.isQuick) return;
		if (slot === null) {
			screens.show(TITLE_ID);
			screens.close(STYLES_ID);
			this.#undo();
			await games.startNew();
			return;
		}
		this.#before = null;
		screens.close(STYLES_ID);
		settings.remember(settings.teacher.learned);
		playthrough.slot = slot;
		playthrough.engine.setOut(god);
		playthrough.save();
		this.enter();
	}

	/** Puts back what was open before a quick game that never began. */
	#undo(): void {
		if (this.#before === null) return;
		let { engine, hasSave, hasTrip, look } = this.#before;
		this.#before = null;
		Object.assign(this.#play.playthrough, { hasSave, hasTrip });
		this.#play.openPlaythrough(engine, look);
	}

	/** Leaves the playthrough, which goes back to how it was saved, for the title. */
	leave(): void {
		this.#undo();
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
