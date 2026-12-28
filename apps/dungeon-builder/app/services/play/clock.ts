/**
 * Turns the time of the page into steps of the simulation. The steps are always as long, so the pace only
 * changes how many are played, and a page that was away or runs slow goes on from where it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { STEPS_PER_SECOND } from "~/app/services/game/types";

/** The paces a player chooses from. */
export const PACES = [1, 2, 4] as const;

export type Pace = (typeof PACES)[number];

/** The most milliseconds of the page one frame answers for. */
const LONGEST_FRAME = 100;

/** Milliseconds a frame may spend playing steps before it gives the rest up. */
const BUDGET = 24;

/** The clock of a game. */
export class Clock {
	pace: Pace = 1;
	isPaused = false;
	/** Something covers the game, so it waits without forgetting whether the player had paused it. */
	isHeld = false;
	/** Milliseconds of the page spent playing. */
	played = 0;
	#last: number | null = null;
	#owed = 0;

	/** Plays the steps due at `now`, and answers how many were played. */
	advance(now: number, step: () => void, read: () => number = () => performance.now()): number {
		let passed = this.#last === null ? 0 : Math.max(0, now - this.#last);
		this.#last = now;
		if (this.isPaused || this.isHeld) return 0;
		let shown = Math.min(passed, LONGEST_FRAME);
		this.played += shown;
		this.#owed += (shown * this.pace * STEPS_PER_SECOND) / 1000;
		let due = Math.floor(this.#owed + 1e-6);
		this.#owed = Math.max(0, this.#owed - due);
		let started = read();
		for (let played = 0; played < due; played += 1) {
			if (read() - started > BUDGET) return played;
			step();
		}
		return due;
	}
}
