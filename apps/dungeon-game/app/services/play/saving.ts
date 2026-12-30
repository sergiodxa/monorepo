/**
 * Saves the game the moment the player asks for it in the pause, and says how it went: that it was
 * saved, or what has to end before it can be.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Play } from "./play";

/** How the last save asked for went: done, too soon, or refused by the browser. */
export type Saved = "done" | "fight" | "busy" | "failed";

/** The saves the player asks for on one page. */
export class Saving {
	/** How the last one went, or null before one is asked for in this pause. */
	said: Saved | null = null;
	#play: Play;

	/** Saves the playthrough of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Forgets how the last one went, for a pause that has just begun. */
	forget(): void {
		this.said = null;
	}

	/**
	 * Saves now. The answer before it leaves the page first, so a screen reader also says the same words
	 * the second time.
	 */
	async ask(): Promise<void> {
		let { engine, keeping, playthrough, sounds } = this.#play;
		let answer: Saved = engine.unsavable ?? (playthrough.save() ? "done" : "failed");
		if (answer === "done") void keeping.ask();
		else sounds.play("refuse", 0.4);
		this.forget();
		await this.#play.update();
		this.said = answer;
		await this.#play.update();
	}
}
