/**
 * The way to fight the player is looking at before the playthrough has a god, and the ways to go through
 * them all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { GodId } from "~/app/services/game/types";
import type { HeroPictures, Wardrobe } from "~/resources/art/artwork";

import { STYLE_ORDER, styleBeside } from "~/app/services/game/fighting-styles";
import { startingGear } from "~/app/services/game/gear";
import { GIFTS } from "~/app/services/game/gifts";
import { createWardrobe } from "~/resources/art/artwork";

import type { Play } from "./play";

import { outfitOf } from "./outfit";
import { ARRIVAL_ID, STYLES_ID, TITLE_ID } from "./screen";

/** The question that comes before the choice is final. */
export const SURE_ID = "fighting-sure";

/** The choice of a god, on one page. */
export class FightingChoice {
	/** The god whose style is on the page. */
	god: GodId = STYLE_ORDER[0]!;
	/** The character with the gifts that are worn on the body rather than held, by who gives them. */
	#dressed = new Map<GodId, Wardrobe>();
	#play: Play;

	/** Chooses for the playthrough of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Goes back to the first style, for another character. */
	start(): void {
		this.god = STYLE_ORDER[0]!;
		void this.#dress();
	}

	/** The character as the god on the page leaves them, or null until they are drawn. */
	get pictures(): HeroPictures | null {
		let { playthrough } = this.#play;
		return playthrough.picturesOf(this.#dressed.get(this.god) ?? playthrough.wardrobe);
	}

	/** Draws the character once for each gift that goes on the hands, so going along the row waits for nothing. */
	async #dress(): Promise<void> {
		let { look } = this.#play.playthrough;
		this.#dressed.clear();
		for (let god of STYLE_ORDER) {
			let { left, right } = GIFTS[god];
			let outfit = outfitOf({ ...startingGear(), left, right });
			if ((outfit.hands ?? null) === null) continue;
			let drawn = await wrap(() => createWardrobe(look, outfit));
			if (this.#play.playthrough.look !== look) return;
			if (!isFailure(drawn)) this.#dressed.set(god, drawn.data);
		}
		void this.#play.update();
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
		let { engine, entrance, notices, playthrough, screens } = this.#play;
		screens.close(SURE_ID);
		if (entrance.isQuick) {
			void entrance.setOut(this.god);
			return;
		}
		screens.close(STYLES_ID);
		engine.chooseGod(this.god);
		playthrough.save();
		notices.clear();
		void this.#play.update();
	}

	/** Lets chance choose any of the gods, and begins with them. */
	draw(): void {
		this.god = STYLE_ORDER[Math.floor(Math.random() * STYLE_ORDER.length)]!;
		this.take();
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
