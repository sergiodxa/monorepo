/**
 * The list of spells of the pause under way: which one the player looks at, and which one was picked to
 * change its button. Picking a second place changes both, so a spell always has one button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { swapSpells } from "~/app/services/game/magic/progress";

import type { Play } from "./play";

/** The list of spells of one page. */
export class SpellPlaces {
	/** The place whose spell is told about. */
	shown = 0;
	/** The place picked to change its button, or null. */
	picked: number | null = null;
	#play: Pick<Play, "engine" | "playthrough" | "sounds" | "update">;

	/** Lists the spells of the character of a page. */
	constructor(play: Pick<Play, "engine" | "playthrough" | "sounds" | "update">) {
		this.#play = play;
	}

	/** Begins at the first place with nothing picked, which is also how it is left. */
	open(): void {
		this.shown = 0;
		this.picked = null;
	}

	/** Tells about the spell of a place. */
	show(slot: number): void {
		if (slot === this.shown) return;
		this.shown = slot;
		void this.#play.update();
	}

	/**
	 * Picks the spell of a place, lets go of it when it was the picked one, or changes it with the picked one,
	 * which is saved. A free place can only be the second one.
	 */
	press(slot: number): void {
		let { engine, playthrough, sounds } = this.#play;
		let { magic } = engine.progress;
		this.shown = slot;
		if (this.picked === slot) {
			this.picked = null;
		} else if (this.picked !== null) {
			swapSpells(magic, this.picked, slot);
			this.picked = null;
			sounds.play("equip", 0.4);
			playthrough.save();
		} else if (magic.slots[slot] === null) {
			sounds.play("refuse", 0.4);
		} else {
			this.picked = slot;
		}
		void this.#play.update();
	}
}
