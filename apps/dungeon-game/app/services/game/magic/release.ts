/**
 * Where a spell would go if it left now, and letting it out into the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Landing, Release } from "./craft";

import { pointAhead } from "./aim";
import { CRAFTS } from "./branches/crafts";
import { SPELLBOOK } from "./spells";

/** Where a spell would go if it left now, exactly as {@link releaseSpell} sends it. */
export function landingsOf(aimed: Aimed): Landing {
	let { hero, room, spell, target } = aimed;
	let { direction, foe } = target;
	let {
		circles = [],
		foes = foe === null ? [] : [foe],
		reach = SPELLBOOK[spell].numbers.range,
		wall = null,
	} = CRAFTS[spell].shapes?.(aimed) ?? {};
	if (reach === 0) return { direction, distance: 0, foes, circles, wall };
	let end = foe ?? circles[0] ?? wall ?? pointAhead(room, hero, direction, reach);
	let distance = Math.hypot(end.x - hero.x, end.y - hero.y);
	return { direction, distance, foes, circles, wall };
}

/** Lets a cast out into the room; `restore` gives mana back for the spells that recover it. */
export function releaseSpell(release: Release, restore: (mana: number) => void): void {
	CRAFTS[release.cast.spell].release(release, restore);
}

/** Keeps a cast that lasts while its button is down going for a step. */
export function sustainSpell(release: Release, seconds: number): void {
	CRAFTS[release.cast.spell].sustain?.(release, seconds);
}
