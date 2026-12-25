/**
 * What the places a spell leaves do besides hitting whoever is inside: a whirlwind drags, a hurricane
 * goes with the character, a sanctuary gives them strength back and a mist hides them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { directionTo } from "../combat";
import { mindOf } from "../foes/mind";
import { isUnseen, swayOf } from "../foes/state";
import { move } from "../movement";

import type { SpellWorld, SpellZone } from "./field";

import { MIST, SANCTUARY, WHIRLWIND } from "./balance";

/** Drags the foes inside to the middle, as far as the floor lets them and their weight gives in. */
function drag({ room }: SpellWorld, zone: SpellZone, seconds: number): void {
	for (let foe of room.foes) {
		let distance = Math.hypot(foe.x - zone.x, foe.y - zone.y);
		let left = distance - WHIRLWIND.eye;
		if (distance > zone.radius || left <= 0 || isUnseen(foe)) continue;
		let far = Math.min(left, WHIRLWIND.drags * swayOf(foe) * seconds);
		let way = directionTo(foe, zone);
		move(room, foe, { x: way.x * far, y: way.y * far }, { foe: true });
	}
}

/** Gives stamina to the character inside, and answers the mana it gives them too. */
function shelter(world: SpellWorld, { cast, radius, x, y }: SpellZone, seconds: number): number {
	let { hero } = world;
	if (Math.hypot(hero.x - x, hero.y - y) > radius) return 0;
	let stamina = cast.effects.has("stamina") ? SANCTUARY.more : SANCTUARY.stamina;
	world.refresh(stamina * seconds);
	return cast.effects.has("mana") ? SANCTUARY.mana * seconds : 0;
}

/** Hides the character from the foes inside, and for a moment from those who come out. */
function blind({ room }: SpellWorld, { radius, x, y }: SpellZone): void {
	for (let foe of room.foes) {
		if (Math.hypot(foe.x - x, foe.y - y) <= radius) mindOf(foe).lost = MIST.blinds;
	}
}

/** Does what a place does all the time, and answers the mana it gives back in the step. */
export function tend(world: SpellWorld, zone: SpellZone, seconds: number): number {
	switch (zone.kind) {
		case "whirlwind":
			drag(world, zone, seconds);
			return 0;
		case "hurricane":
			zone.x = world.hero.x;
			zone.y = world.hero.y;
			return 0;
		case "sanctuary":
			return shelter(world, zone, seconds);
		case "mist":
			blind(world, zone);
			return 0;
		default:
			return 0;
	}
}
