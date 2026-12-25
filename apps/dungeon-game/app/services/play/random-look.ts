/**
 * A look drawn at random, for whoever wants to be surprised or a place to start from. Hair, skin, eyes
 * and clothes are as likely as each other, and what goes on a face comes now and then, so most of the
 * characters keep a clear face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Look } from "~/app/services/game/look";

import {
	BEARDS,
	DYES,
	EYES,
	FACES,
	HAIR_COLORS,
	HAIRSTYLES,
	MARKS,
	showsStreak,
	SKINS,
} from "~/app/services/game/look";

/** How often each thing comes up. A beard or a mark that comes up may still be none. */
const CHANCES = { beard: 0.4, mark: 0.4, earrings: 0.25, pointedEars: 0.15, streak: 0.15 } as const;

/**
 * Draws a look, painted to match its clothes as every first armor is.
 *
 * @param roll A number from 0 to under 1, different each time.
 */
export function randomLook(roll: () => number = Math.random): Look {
	function one<Item>(list: ReadonlyArray<Item>): Item {
		return list[Math.floor(roll() * list.length)]!;
	}

	let cloth = one(DYES);
	let look: Look = {
		hair: one(HAIRSTYLES),
		hairColor: one(HAIR_COLORS),
		skin: one(SKINS),
		eyes: one(EYES),
		cloth,
		paint: cloth,
		face: one(FACES),
		beard: roll() < CHANCES.beard ? one(BEARDS) : "none",
		mark: roll() < CHANCES.mark ? one(MARKS) : "none",
		earrings: roll() < CHANCES.earrings,
		pointedEars: roll() < CHANCES.pointedEars,
		streak: roll() < CHANCES.streak,
	};
	return { ...look, streak: look.streak && showsStreak(look) };
}
