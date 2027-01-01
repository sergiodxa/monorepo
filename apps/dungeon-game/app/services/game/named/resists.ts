/**
 * What the pieces in use resist of the elements: whether a blow of one costs nothing to block, and what is left on
 * the character of what it leaves. Everything that reaches them with an element asks here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MagicDamageType } from "../damage";
import type { Game } from "../engine";
import type { HitEffects } from "../weapons/effects";

import type { Resistance } from "./powers";

import { featsOf } from "./feats";
import { inUse, powerWith } from "./using";

/** What tells which elements the character resists. */
type Bearer = Pick<Game, "hero" | "progress">;

/** The element the shield in use took from the last blow it blocked, or null while it holds none. */
export function heldElement({ hero, progress }: Bearer): MagicDamageType | null {
	return powerWith(progress.gear, "holdsElement") === null ? null : featsOf(hero).element;
}

/** What resists an element among the pieces in use, or null while the character has nothing against it. */
export function resistanceTo(bearer: Bearer, element: MagicDamageType | null): Resistance | null {
	if (element === null) return null;
	for (let { power } of inUse(bearer.progress.gear)) {
		if (power.resists?.element === element) return power.resists;
	}
	return heldElement(bearer) === element ? { element } : null;
}

/**
 * What ails the character once their pieces have resisted it: fire, poison, water and any push go by what they are, and
 * slowness and the pull of water only when the blow or the place is of that element.
 */
export function withstood(
	bearer: Bearer,
	effects: HitEffects,
	element: MagicDamageType | null,
): HitEffects {
	let resists = (one: MagicDamageType) => resistanceTo(bearer, one) !== null;
	let left = { ...effects };
	if (left.burn !== undefined && resists("fire")) delete left.burn;
	if (left.poison !== undefined && resists("darkness")) delete left.poison;
	if (left.soak !== undefined && resists("water")) delete left.soak;
	if (left.slow !== undefined && element === "ice" && resists("ice")) delete left.slow;
	let isHeld = (left.drag ?? 0) < 0 && resists("wind");
	let isDry = element === "water" && resists("water");
	if (left.drag !== undefined && (isHeld || isDry)) delete left.drag;
	return left;
}
