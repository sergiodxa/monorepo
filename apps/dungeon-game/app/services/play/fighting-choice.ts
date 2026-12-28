/**
 * The way to fight the player is looking at before the playthrough has a god, and the ways to go through
 * them all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import { STYLE_ORDER, styleBeside } from "~/app/services/game/fighting-styles";

import type { Play } from "./play";

import { ARRIVAL_ID, STYLES_ID, TITLE_ID } from "./screen";

/** The question that comes before the choice is final. */
export const SURE_ID = "fighting-sure";

/** The choice of a way to fight, on one page. */
export class FightingChoice {
	/** The god whose style is on the page. */
	god: GodId = STYLE_ORDER[0]!;
	#play: Play;

	/** Chooses for the playthrough of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Goes back to the first style, for another character. */
	start(): void {
		this.god = STYLE_ORDER[0]!;
	}

	/** Moves some places along the row, around its ends. */
	move(by: number): void {
		this.god = styleBeside(this.god, by);
		void this.#play.update();
	}

	/** Asks whether the player is sure, with the pointer on the answer that chooses nothing. */
	ask(): void {
		this.#play.screens.show(SURE_ID);
	}

	/** Takes the style, for the whole playthrough. */
	take(): void {
		let { engine, notices, playthrough, screens } = this.#play;
		screens.close(SURE_ID);
		screens.close(STYLES_ID);
		engine.chooseGod(this.god);
		playthrough.save();
		notices.clear();
		void this.#play.update();
	}

	/** Leaves the choice for later, back at the title, which covers the page before anything calls for it again. */
	leave(): void {
		this.#play.screens.show(TITLE_ID);
		this.#play.entrance.leave();
	}

	/** Closes the gift, and tells a character who has yet to register what their first day is made of. */
	closeGift(): void {
		let { engine, screens } = this.#play;
		let isSent = engine.gift?.isSent === true;
		engine.closeGift();
		if (isSent) void screens.open(ARRIVAL_ID);
		else void this.#play.update();
	}
}
