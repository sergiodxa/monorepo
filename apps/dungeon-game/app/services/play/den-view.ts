/**
 * Where the view goes in the den of a dragon with a name, wider than any window that shows a room whole: toward the
 * dragon while it fights, as far as the character still has room around them, so a blow is seen before it comes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "~/app/services/game/types";

import { isDen } from "~/app/services/game/floor";
import { isGuard } from "~/app/services/game/foes/bosses";
import { isAwake, isBeaten } from "~/app/services/game/foes/state";

/** The share of the way to the dragon the view goes, and the least room it leaves around the character, in pixels. */
const LEANS = { share: 0.5, keeps: { x: 46, y: 72 } } as const;

/** How fast the view goes there and back, as the share of what is left that it takes in a second. */
const PACE = 2.4;

/** The longest step between two frames, in seconds, so a page that was hidden goes on where it was. */
const LONGEST = 0.1;

/** How high over its feet the middle of a dragon is, in pixels. */
const MIDDLE = 40;

/** A number kept between its opposite and itself. */
function within(value: number, most: number): number {
	return Math.max(-most, Math.min(most, value));
}

/** How far from the character the view wants to be, in a window of some size; nothing without a dragon awake. */
export function leanFor(room: Room, hero: Vector, view: { width: number; height: number }): Vector {
	let dragon = isDen(room)
		? room.foes.find((foe) => isGuard(foe.species) && isAwake(foe) && !isBeaten(foe))
		: undefined;
	if (dragon === undefined) return { x: 0, y: 0 };
	let most = {
		x: Math.max(0, view.width / 2 - LEANS.keeps.x),
		y: Math.max(0, view.height / 2 - LEANS.keeps.y),
	};
	return {
		x: within((dragon.x - hero.x) * LEANS.share, most.x),
		y: within((dragon.y - MIDDLE - hero.y) * LEANS.share, most.y),
	};
}

/** How far the view is from the character, which moves little by little so it never jumps with the dragon. */
export class Lean {
	#at: Vector = { x: 0, y: 0 };
	#time = 0;

	/** How far it is now. */
	get at(): Readonly<Vector> {
		return this.#at;
	}

	/** Goes some of the way to where it should be, once in each frame. */
	follow(to: Vector, time: number): void {
		let seconds = Math.min(LONGEST, Math.max(0, time - this.#time));
		this.#time = time;
		let share = 1 - Math.exp(-PACE * seconds);
		this.#at = {
			x: this.#at.x + (to.x - this.#at.x) * share,
			y: this.#at.y + (to.y - this.#at.y) * share,
		};
	}
}
