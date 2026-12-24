/**
 * What the effects of a foe's hit do to the character while they last: fire wears the armor, slowness
 * holds the feet back and poison takes stamina. None of them wounds, so every wound comes from a hit
 * the character could have seen coming.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hero } from "./types";
import type { HitEffects } from "./weapons/effects";

import { AILMENTS } from "./weapons/effects";

/** The seconds left of each effect on the character. */
export type Ailing = Pick<Hero, "burning" | "slowed" | "poisoned" | "venom">;

/**
 * Leaves on the character what a hit or a place carries. An effect already on them lasts the longer of
 * both, and of two poisons only the strongest `venom`, in stamina each second, is felt.
 */
export function sicken(
	hero: Ailing,
	{ burn = 0, slow = 0, poison = 0 }: HitEffects,
	venom: number = AILMENTS.poison.stamina,
): void {
	let lasting = (left: number, seconds: number) => Math.min(AILMENTS.most, Math.max(left, seconds));
	hero.burning = lasting(hero.burning, burn);
	hero.slowed = lasting(hero.slowed, slow);
	if (poison <= 0) return;
	hero.venom = hero.poisoned > 0 ? Math.max(hero.venom, venom) : venom;
	hero.poisoned = lasting(hero.poisoned, poison);
}

/** Runs the effects for a step, and answers the seconds of fire and of poison lived through in it. */
export function ail(hero: Ailing, seconds: number): { burnt: number; poisoned: number } {
	let burnt = Math.min(hero.burning, seconds);
	let poisoned = Math.min(hero.poisoned, seconds);
	hero.burning -= burnt;
	hero.poisoned -= poisoned;
	hero.slowed = Math.max(0, hero.slowed - seconds);
	return { burnt, poisoned };
}

/** Clears everything a hit left on the character, as happens once they are out of the dungeon. */
export function cure(hero: Ailing): void {
	Object.assign(hero, { burning: 0, poisoned: 0, slowed: 0, venom: 0 });
}
