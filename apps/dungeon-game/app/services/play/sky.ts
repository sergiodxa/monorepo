/**
 * The sky over the town, which follows the light or dark mode of the player's browser: day in light mode
 * and night in dark mode. The days of the calendar pass on their own, whatever the sky shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DAY } from "~/app/services/game/balance";

/** Seconds a dusk or a dawn takes when the mode changes while the game is open. */
export const TURN_SECONDS = 2.5;

/** The sky of one page. */
export class Sky {
	/** Null until the first look at the mode, so the game opens with the sky already in place. */
	#isDark: boolean | null = null;
	#seconds = TURN_SECONDS;

	/** The hour the sky shows, from 0 up to 24: past dawn by day, and past dusk at night. */
	get hour(): number {
		let { from, to } = this.#isDark === true ? DAY.dusk : DAY.dawn;
		return from + ((to - from) * this.#seconds) / TURN_SECONDS;
	}

	/**
	 * Moves the sky on, towards the night in dark mode and towards the day in light mode. A change half way
	 * through a dusk starts the dawn from the same darkness, and the other way round.
	 */
	step(seconds: number, isDark: boolean): void {
		if (this.#isDark === isDark) {
			this.#seconds = Math.min(TURN_SECONDS, this.#seconds + seconds);
			return;
		}
		if (this.#isDark !== null) this.#seconds = TURN_SECONDS - this.#seconds;
		this.#isDark = isDark;
	}
}
