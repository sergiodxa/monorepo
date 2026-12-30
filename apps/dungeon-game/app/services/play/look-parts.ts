/**
 * The parts of a character's look the player chooses one by one, in the order their list has them, and what
 * choosing something in one of them does to the look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Look } from "~/app/services/game/look";

/** The parts, each by the field of the look it is about. The one of the marks also has what is on or off. */
export const LOOK_PARTS = [
	"hair",
	"hairColor",
	"skin",
	"face",
	"eyes",
	"beard",
	"mark",
	"cloth",
] as const satisfies ReadonlyArray<keyof Look>;

/** The parts a barber can change. */
export const BARBER_PARTS = [
	"hair",
	"hairColor",
	"beard",
] as const satisfies ReadonlyArray<LookPart>;

/** One of those parts. */
export type LookPart = (typeof LOOK_PARTS)[number];

/** The part with a name, or null when it is no part. */
export function partNamed(name: string | undefined): LookPart | null {
	return LOOK_PARTS.find((part) => part === name) ?? null;
}

/**
 * The look with one field changed, from the name and value of the control. The first armor comes painted
 * in the color of the clothes it covers.
 */
export function pickLook(look: Look, name: string, value: string | boolean): Look {
	if (!(name in look)) return look;
	let next = { ...look, [name]: value };
	return name === "cloth" ? { ...next, paint: next.cloth } : next;
}

/** Whether two looks draw the same character. */
export function isSameLook(one: Look, other: Look): boolean {
	return (Object.keys(one) as Array<keyof Look>).every((name) => one[name] === other[name]);
}
