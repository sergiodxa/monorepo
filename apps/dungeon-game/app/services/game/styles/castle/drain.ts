/**
 * Life taken with a blow: what tells whether the last blow of a monster really reached the character, for the ones that
 * live on the wounds they make. A blow that was dodged, blocked or answered feeds nobody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe } from "../../types";

/** How the character was when the last blow of each monster was about to reach them. */
const BEFORE = new WeakMap<Foe, { wounds: number; condition: number }>();

/** Remembers how the character is just before a blow; a craft calls it as the blow lands. */
export function aimBlow({ hero }: Game, foe: Foe): void {
	BEFORE.set(foe, { wounds: hero.wounds, condition: hero.armor.condition });
}

/** Whether the last blow of a monster got through, answered once for each blow. */
export function hasBitten({ hero }: Game, foe: Foe): boolean {
	let before = BEFORE.get(foe);
	BEFORE.delete(foe);
	if (before === undefined) return false;
	return hero.wounds > before.wounds || hero.armor.condition < before.condition;
}
