/**
 * The link after a finisher: the instant in which the weapon flashes, once the last hit of a chain has
 * cut, and what a press inside it goes straight on to. A press before the flash gives it up, so the
 * player waits for it instead of pressing over and over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Gear, Hand, HeroAction } from "../types";

import { LINK } from "../balance";

import type { Fighting } from "./moves";

import { isFinisher } from "./chain";
import { blowOf, heldIn, timeOf } from "./hands";

/** A press that goes on from a finisher: a heavy hit or shot, or a charged attack that needs no holding. */
export interface Following {
	kind: "heavy" | "charged";
	hand: Hand;
	weapon: Fighting;
}

/** The second of a finisher its weapon flashes at: the end of its cut, or a moment after a shot leaves. */
function flashAt(action: HeroAction & { kind: "swing" }): number {
	return timeOf(action) * (blowOf(action)?.edge.to ?? LINK.rest);
}

/**
 * Opens the link in the step a finisher gets to its flash, unless something was pressed since it began. The
 * flash of a chakram waits for the hand to catch it.
 */
export function openLink(
	game: Game,
	action: HeroAction & { kind: "swing" },
	seconds: number,
): void {
	let { hero } = game;
	if (
		action.weapon === "chakram" ||
		hero.rushed === true ||
		!isFinisher(action.weapon, action.step)
	)
		return;
	let at = flashAt(action);
	if (action.time < at || action.time - seconds >= at) return;
	hero.link = { hand: action.hand, time: LINK.window };
	game.emit("flash", hero);
}

/**
 * What a hand's button links: the heavy hits of what fills both hands, from their own button, and the
 * charged attack of anything held in one. Null for the quick button, whose hits wait for the pause.
 */
export function followingOf(gear: Gear, hand: Hand): Following | null {
	let held = heldIn(gear, hand);
	if (held === null) return null;
	let { isHeavy, weapon } = held;
	if (isHeavy) return { kind: "heavy", hand, weapon };
	let hasHeavy = heldIn(gear, "left")?.isHeavy === true;
	return hasHeavy ? null : { kind: "charged", hand, weapon };
}
