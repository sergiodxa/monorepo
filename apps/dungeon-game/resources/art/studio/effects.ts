/**
 * Every effect of the game by one name, so a page and the thread that paints for it can talk about them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../spells/effect";

import { BLOWS, PATCHES } from "../spells/blows";
import { CHANT_CIRCLES, SANCTUARY_CIRCLES } from "../spells/chant";
import { SPELL_ANIMATIONS } from "../spells/index";
import { LEFT_BEHIND } from "../spells/leavings";
import { BOSS_MARKS, STATE_MARKS } from "../spells/marks";
import { SHOTS } from "../spells/shots";
import { HIDING_SIGNS } from "../spells/signs";
import { STYLE_EFFECTS } from "../styles/effects";

/** Joins the parts of a group under its name. */
function named(
	name: string,
	parts: Readonly<Record<string, Animation>>,
): ReadonlyArray<readonly [string, Animation]> {
	return Object.entries(parts).map(([part, animation]) => [`${name}/${part}`, animation]);
}

/** The effects by name: `fireball/flight`, `chant/fire/turns`, `blow/slam`. */
export const EFFECTS: ReadonlyMap<string, Animation> = new Map([
	...named("shot", SHOTS),
	...named("state", STATE_MARKS),
	...named("boss-state", BOSS_MARKS),
	...named("sign", HIDING_SIGNS),
	...named("blow", BLOWS),
	...named("patch", PATCHES),
	...named("left", LEFT_BEHIND),
	...Object.entries(CHANT_CIRCLES).flatMap(([element, parts]) => named(`chant/${element}`, parts)),
	...named("sanctuary", SANCTUARY_CIRCLES),
	...Object.entries(SPELL_ANIMATIONS).flatMap(([spell, parts]) => named(spell, parts)),
	...Object.entries(STYLE_EFFECTS),
]);

/** The names of the effects that foes use, whatever the character knows. */
export const FOE_EFFECTS: ReadonlyArray<string> = [...EFFECTS.keys()].filter(
	(name) =>
		/^(shot|state|boss-state|sign|blow|patch|left)\//.test(name) ||
		["fireball/flight", "shard/flight", "spark/flight"].includes(name),
);

/** The names of the effects of a spell, or of a style. */
export function effectsOf(spell: string): string[] {
	return [...EFFECTS.keys()].filter((name) => name.startsWith(`${spell}/`));
}
