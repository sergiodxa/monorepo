/**
 * The gazes that turn to stone: they only work on whoever is looking back, so turning away or going behind something is
 * enough, and a raised guard sends them back at whoever looked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../combat";
import type { Game } from "../../engine";
import type { Foe, HeroAction } from "../../types";

import { directionTo, facingOf } from "../../combat";
import { mindOf } from "../../foes/mind";
import { isGreat } from "../../foes/stray";
import { leave } from "../../weapons/effects";
import { isInSight } from "../../world/geometry";

/**
 * What a gaze does: the seconds the character is of stone, and safe, the ones whoever gets its own look back is, the
 * ones it is slow for when it is too great to turn to stone, and the ones before a look can do that to it again.
 */
export const GAZE = { stone: 1.2, returned: 3, slows: 2, again: 5 } as const;

/** Those whose look has just landed. */
const LANDED = new WeakSet<Foe>();

/** The action each character stands still as stone with. */
const STONE = new WeakMap<Game["hero"], HeroAction>();

/** The seconds the character has been made of stone for, or null while they are flesh. */
export function stoneOf({ hero }: Pick<Game, "hero">): number | null {
	let { action } = hero;
	return action.kind === "stagger" && STONE.get(hero) === action ? action.time : null;
}

/** Whether the character is looking at a foe with nothing in between. */
export function isLookingAt({ hero, room }: Game, foe: Foe): boolean {
	return hero.facing === facingOf(directionTo(hero, foe)) && isInSight(room, foe, hero);
}

/** Gives a foe its own look back. */
function sendBack(game: Game, foe: Foe): void {
	let mind = mindOf(foe);
	if (mind.supple > 0) return;
	game.emit("parried", game.hero);
	if (isGreat(foe)) {
		mind.supple = GAZE.again;
		leave(foe, { slow: GAZE.slows });
		return;
	}
	mind.supple = GAZE.returned + GAZE.again;
	mind.stone = { left: GAZE.returned, shards: 0, slows: 0 };
}

/** Lands a look on the character: nothing when they look away, and back at its owner behind a raised guard. */
export function landGaze(game: Game, foe: Foe, hit: Hit): Hit | null {
	if (!isLookingAt(game, foe)) return null;
	if (game.hero.guard !== null) {
		sendBack(game, foe);
		return null;
	}
	LANDED.add(foe);
	return hit;
}

/** Turns to stone the character a look has just staggered, who nothing hurts until they are flesh again. */
export function setInStone({ hero }: Game, foe: Foe): boolean {
	if (!LANDED.delete(foe) || hero.action.kind !== "stagger") return false;
	hero.action.length = Math.max(hero.action.length, GAZE.stone);
	hero.safe = Math.max(hero.safe, GAZE.stone + 0.2);
	STONE.set(hero, hero.action);
	return false;
}
