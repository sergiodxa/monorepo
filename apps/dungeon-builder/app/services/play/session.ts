/**
 * What goes on around a game: the language of the page, the drawings, which load once, the dungeon being
 * played, and keeping it in the browser, by hand and by itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { systemRandom } from "@sdxc/random";
import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { TypedEventTarget } from "remix/component";

import type { Listing, SavedDungeon, SaveError, SaveKind } from "~/app/models/saved-dungeons";
import type { Art } from "~/resources/art/types";
import type { Words } from "~/resources/locales/en";

import { FavoriteMonsters } from "~/app/models/favorite-monsters";
import { SavedDungeons, UnreadableError } from "~/app/models/saved-dungeons";
import { Simulation } from "~/app/services/game/simulation";
import { loadArt } from "~/resources/art/art";
import { EN } from "~/resources/locales/en";
import { ES } from "~/resources/locales/es";

import { Play } from "./play";
import { hasRoom } from "./screen";

/** The languages the game speaks. */
export type Language = "en" | "es";

/** Milliseconds between two automatic saves. */
const SAVE_EVERY = 60_000;

/** The first language of a reader the game speaks, or English. */
export function languageOf(languages: readonly string[]): Language {
	let known = languages.map((tag) => tag.slice(0, 2).toLowerCase());
	return known.find((tag): tag is Language => tag === "en" || tag === "es") ?? "en";
}

/** A save that was opened and only waits to be played. */
export interface Opened {
	id: string;
	kind: SaveKind;
	name: string;
	saved: SavedDungeon;
	simulation: Simulation;
}

/**
 * Whether playing on from a save writes, sooner or later, over something that came after it: what is new in
 * the game being played, when it is the same dungeon, or that dungeon's automatic save. Automatic saves are
 * written only when something changed, so a later one always holds more.
 */
export function goesBack(
	target: { kind: SaveKind; savedAt: number },
	automatic: number | null,
	hasNews: boolean,
): boolean {
	if (hasNews) return true;
	return target.kind === "hand" && automatic !== null && automatic > target.savedAt;
}

/** The page of the game. It dispatches `change` when it looks different. */
export class Session extends TypedEventTarget<{ change: Event }> {
	readonly saves = new SavedDungeons();
	readonly favorites = new FavoriteMonsters();
	language: Language = "en";
	play: Play | null = null;
	/** The name of the dungeon being played. */
	name = "";
	/** How many games were started, which tells one from the next even with the same seed. */
	games = 0;
	hasFailed = false;
	isMenuOpen = false;
	/** A question covers the game, which waits for the answer. */
	isAsking = false;
	/** The page has no room for the game, which waits until it does. */
	isTooSmall = false;
	/** A save could not be read when the page opened. */
	hasBroken = false;
	/** How the last automatic save went, and which one it was, or null before the first. */
	automatic: { count: number; error: SaveError | null } | null = null;
	#art: Art | null = null;
	/** The dungeon being played, known by the moment it was begun. */
	#id = "";
	#isOpened = false;

	/** The words of the page in its language. */
	get words(): Words {
		return this.language === "es" ? ES : EN;
	}

	/** Takes the page: opens the game once there is room for it, and saves until the signal is aborted. */
	begin(languages: readonly string[], signal: AbortSignal): void {
		this.language = languageOf(languages);
		let measure = () => {
			this.isTooSmall = !hasRoom(window.innerWidth, window.innerHeight);
			this.#hold();
			this.#changed();
			if (!this.isTooSmall && !this.#isOpened) void this.#open(signal);
		};
		measure();
		window.addEventListener("resize", measure, { signal });
		let timer = setInterval(() => void this.keep(), SAVE_EVERY);
		signal.addEventListener("abort", () => clearInterval(timer));
		window.addEventListener("pagehide", () => void this.keep(), { signal });
		document.addEventListener(
			"visibilitychange",
			() => {
				if (document.visibilityState === "hidden") this.keep();
			},
			{ signal },
		);
	}

	/** Loads the drawings, and goes to the last dungeon that can be read or to a new one. */
	async #open(signal: AbortSignal): Promise<void> {
		this.#isOpened = true;
		try {
			this.#art = await loadArt();
		} catch {
			this.hasFailed = true;
			return this.#changed();
		}
		if (signal.aborted) return;
		for (let listing of this.saves.list()) {
			let opened = this.read(listing);
			if (isFailure(opened)) {
				this.hasBroken = true;
				continue;
			}
			this.resume(opened.data);
			break;
		}
		if (this.play === null) this.start("");
		if (this.saves.list().length > 0) this.openMenu();
	}

	/** Starts a dungeon with a seed, or with one at random when it is empty. */
	start(seed: string): void {
		let chosen = seed.trim() === "" ? String(systemRandom().int(1000, 999_999)) : seed.trim();
		let now = new Date();
		this.#id = generateUUID();
		this.name = this.words.menu.dungeonOf(this.dateOf(now.getTime()));
		this.#enter(new Simulation(chosen));
	}

	/** Reads a save without leaving the dungeon being played. */
	read({ id, kind, name }: Listing): Result<Opened, UnreadableError> {
		let saved = this.saves.read(id, kind);
		if (isFailure(saved)) return saved;
		let loaded = Simulation.load(saved.data.game);
		if (isFailure(loaded)) return failure(new UnreadableError(loaded.error.message));
		return success({ id, kind, name, saved: saved.data, simulation: loaded.data });
	}

	/** Whether playing on from a save gives up something that came after it. */
	goesBack({ id, kind, saved }: Opened): boolean {
		let automatic = this.saves.read(id, "auto");
		return goesBack(
			{ kind, savedAt: saved.savedAt },
			isFailure(automatic) ? null : automatic.data.savedAt,
			this.isPlaying(id) && this.play?.hasNews === true,
		);
	}

	/** Plays on from a save. */
	resume({ id, name, saved, simulation }: Opened): void {
		this.#id = id;
		this.name = name === "" ? this.words.menu.dungeonOf(this.dateOf(saved.savedAt)) : name;
		this.#enter(simulation, saved);
	}

	/** Whether a save is of the dungeon being played. */
	isPlaying(id: string): boolean {
		return this.#id === id;
	}

	/** Saves the dungeon being played, by hand or over its automatic save. */
	save(kind: SaveKind): Result<void, SaveError> {
		let { play } = this;
		if (play === null) return success(undefined);
		let { ether, tally } = play.world;
		let result = this.saves.write(this.#id, kind, this.name, {
			savedAt: Date.now(),
			played: play.clock.played,
			ether,
			tally: { ...tally },
			floor: play.floor,
			view: play.camera.view,
			told: play.assistant.told,
			game: play.simulation.save(),
		});
		if (isFailure(result)) return result;
		play.hasNews = false;
		this.automatic = kind === "hand" ? null : this.automatic;
		return result;
	}

	/** Saves by itself what is new in the dungeon being played, and remembers how it went. */
	keep(): Result<void, SaveError> {
		if (this.play?.hasNews !== true) return success(undefined);
		let result = this.save("auto");
		let count = (this.automatic?.count ?? 0) + 1;
		this.automatic = { count, error: isFailure(result) ? result.error : null };
		this.#changed();
		return result;
	}

	/** Gives the dungeon being played another name; an empty one leaves it as it was. */
	rename(name: string): Result<void, SaveError> {
		if (name.trim() !== "") this.name = name.trim();
		this.#changed();
		return this.saves.rename(this.#id, this.name);
	}

	/** Covers the game with the menu, which stops it. */
	openMenu(): void {
		this.isMenuOpen = true;
		this.#hold();
		this.#changed();
	}

	/** Goes back to the game as it was: running, or paused by the player. */
	closeMenu(): void {
		this.isMenuOpen = false;
		this.hasBroken = false;
		this.#hold();
		this.#changed();
	}

	/** Has the game wait while a question covers it. */
	ask(isAsking: boolean): void {
		this.isAsking = isAsking;
		this.#hold();
	}

	/** A moment as the player writes it, short. */
	dateOf(time: number): string {
		return new Intl.DateTimeFormat(this.language === "es" ? "es-AR" : "en", {
			day: "numeric",
			month: "short",
			hour: "2-digit",
			minute: "2-digit",
			hourCycle: this.language === "es" ? "h23" : undefined,
		}).format(time);
	}

	#enter(simulation: Simulation, left?: SavedDungeon): void {
		if (this.#art === null) return;
		this.games += 1;
		this.automatic = null;
		this.isAsking = false;
		let { favorites, words } = this;
		this.play = new Play({ simulation, art: this.#art, words, favorites, left });
		this.#hold();
		this.#changed();
	}

	#hold(): void {
		if (this.play === null) return;
		this.play.clock.isHeld = this.isMenuOpen || this.isAsking || this.isTooSmall;
	}

	#changed(): void {
		this.dispatchEvent(new Event("change"));
	}
}
