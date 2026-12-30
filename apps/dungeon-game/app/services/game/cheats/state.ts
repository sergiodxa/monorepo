/**
 * What a playthrough keeps of its cheats: the mark that one was used, which stays for good, and the ones
 * that go on working until they are turned off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

/** The cheats that stay on, in the order the menu shows them. */
export const LASTING = ["life", "stamina", "mana", "rare", "passages", "mount"] as const;

/** A cheat that stays on: endless life, stamina or mana, every foe a rare one, every passage open, or an animal to ride. */
export type LastingCheat = (typeof LASTING)[number];

/** What is saved of the cheats. */
export interface CheatProgress extends Record<LastingCheat, boolean> {
	/** Whether any cheat was ever used here, even if all of them are off now. */
	used: boolean;
}

/**
 * Validates the saved cheats. A save from before them takes {@link noCheats} as its default, and one from
 * before a cheat has it off.
 */
export const CHEATS_SCHEMA = s.object({
	used: s.boolean(),
	life: s.boolean(),
	stamina: s.defaulted(s.boolean(), () => false),
	mana: s.boolean(),
	rare: s.boolean(),
	passages: s.defaulted(s.boolean(), () => false),
	mount: s.defaulted(s.boolean(), () => false),
});

/** A playthrough nobody has cheated in. */
export function noCheats(): CheatProgress {
	return {
		used: false,
		life: false,
		stamina: false,
		mana: false,
		rare: false,
		passages: false,
		mount: false,
	};
}
