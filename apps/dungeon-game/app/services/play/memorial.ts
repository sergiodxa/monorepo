/**
 * The memorial of the church in the browser: where it is kept, and what the player sees of it while they
 * read it. It belongs to the browser and to none of its games, so every one of them shows the same names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, wrap } from "@sdxc/result";

import type { Departed } from "~/app/services/game/world/memorial";
import type { Grave } from "~/app/services/game/world/types";
import type { HeroPictures } from "~/resources/art/artwork";

import { engrave, readMemorial } from "~/app/services/game/world/memorial";
import { createWardrobe } from "~/resources/art/artwork";

import type { Play } from "./play";

import { Dresser } from "./dresser";
import { visitGraveyard } from "./graveyard";
import { outfitOf } from "./outfit";

/** Where the browser keeps it, away from the saved games and from the graves. */
export const MEMORIAL_KEY = "dungeon-game:memorial";

/** What the browser has written, or null when it has nothing or keeps nothing. */
function written(): string | null {
	let kept = wrap(() => localStorage.getItem(MEMORIAL_KEY));
	return isFailure(kept) ? null : kept.data;
}

/** Everyone remembered in this browser, from the last one who fell. */
export async function visitMemorial(): Promise<Departed[]> {
	let { graves } = await visitGraveyard();
	return await readMemorial(written(), graves);
}

/**
 * Writes someone on the memorial, answering whether the browser kept it. It takes the graves as they were
 * before this death, to remember the one it replaces too.
 */
export function keepOnMemorial(departed: Departed, graves: ReadonlyArray<Grave>): boolean {
	let next = engrave(written(), departed, graves);
	return isSuccess(wrap(() => localStorage.setItem(MEMORIAL_KEY, next)));
}

/** The memorial as one page reads it. */
export class Memorial {
	/** Everyone on it from the last one who fell, or null until it is read. */
	entries: ReadonlyArray<Departed> | null = null;
	/** Whoever the player is looking at. */
	chosen: Departed | null = null;
	/** The drawings of whoever they are of, one at a time however many names there are. */
	#drawn: { of: Departed; pictures: HeroPictures } | null = null;
	#dresser = new Dresser();
	#isReading = false;
	#play: Play;

	/** Reads the memorial for a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** The character looked at, or null while they are drawn and for one nobody remembers the look of. */
	get pictures(): HeroPictures | null {
		return this.#drawn !== null && this.#drawn.of === this.chosen ? this.#drawn.pictures : null;
	}

	/** Reads it once for each visit, starting from the last one who fell. */
	async read(): Promise<void> {
		if (this.#isReading || this.entries !== null) return;
		this.#isReading = true;
		this.entries = await visitMemorial();
		this.#isReading = false;
		this.#look(this.entries[0] ?? null);
	}

	/** Looks at someone, by their playthrough. */
	show(run: string): void {
		let next = this.entries?.find((entry) => entry.run === run);
		if (next !== undefined && next !== this.chosen) this.#look(next);
	}

	/** Forgets what was read, so the next visit finds who fell meanwhile. */
	leave(): void {
		this.entries = null;
		this.chosen = null;
		this.#drawn = null;
	}

	/** Shows what is known of someone at once, and their figure when it is drawn. */
	#look(next: Departed | null): void {
		this.chosen = next;
		void this.#play.update();
		void this.#draw(next);
	}

	/** Draws whoever is looked at, in the clothes they fell in. */
	async #draw(departed: Departed | null): Promise<void> {
		if (departed === null || departed.look === null) return;
		let { gear, look } = departed;
		let drawn = await this.#dresser.dress(() =>
			gear === null ? createWardrobe(look) : createWardrobe(look, outfitOf(gear)),
		);
		if (drawn === null || this.chosen !== departed) return;
		let pictures = gear?.body ? drawn.armored : drawn.bare;
		this.#drawn = { of: departed, pictures };
		await this.#play.update();
	}
}
