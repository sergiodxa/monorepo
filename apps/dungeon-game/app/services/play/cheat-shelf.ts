/**
 * The bookcase of the cheats under way, which has every spell there is: the book chosen, the level it is
 * learned at, and the place it goes in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "~/app/services/game/magic/spells";

import { SPELL_LEVEL } from "~/app/services/game/cheats/balance";
import { knownSpell } from "~/app/services/game/magic/progress";
import { SPELLS } from "~/app/services/game/magic/spells";

import type { Play } from "./play";

import { Shelves } from "./bookcase";
import { CHEAT_WINDOWS } from "./cheat-ids";

/** What starts the value of the button of a branch in the cheats. The rest of it is the branch. */
export const CHEAT_BRANCH_INTENT = "cheat-branch:";

/** What the button that goes back to the shelves of the cheats says to the page. */
export const CHEAT_SHELVES_INTENT = "cheat-shelves";

/** The bookcase of the cheats of one page. */
export class CheatShelf {
	/** Whether its window is on the page. */
	isOpen = false;
	readonly shelves: Shelves;
	/** The spell of the book taken from its shelf, and the level to learn it at. */
	spell: SpellId = SPELLS[0];
	level = 1;
	readonly #play: Play;

	/** Fills the bookcase for the character of a page. */
	constructor(play: Play) {
		this.#play = play;
		this.shelves = new Shelves(play, CHEAT_BRANCH_INTENT);
	}

	/** Steps up to the shelves. */
	open(): void {
		this.isOpen = true;
		this.shelves.reset();
	}

	/** Steps away from them. */
	leave(): void {
		this.isOpen = false;
		void this.#play.update();
	}

	/** Opens the book of a spell, at the level the character knows it or at the first one. */
	async take(id: string): Promise<void> {
		let spell = SPELLS.find((one) => one === id);
		if (spell === undefined) return;
		this.spell = spell;
		this.level = knownSpell(this.#play.engine.progress.magic, spell)?.level ?? 1;
		await this.#play.update();
		this.#play.screens.show(CHEAT_WINDOWS.spell);
	}

	/** Moves the level to learn the spell at. */
	moveLevel(by: number): void {
		this.pickLevel(this.level + by);
	}

	/** Picks the level to learn the spell at. */
	pickLevel(level: number): void {
		this.level = Math.min(SPELL_LEVEL, Math.max(1, level));
		void this.#play.update();
	}
}
