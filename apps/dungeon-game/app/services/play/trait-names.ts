/**
 * The names of the traits in the player's language, which show over a champion when it notices the
 * character, and the color each one has wherever it appears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Trait } from "~/app/services/game/foes/traits";

import { TRAITS } from "~/app/services/game/foes/traits";

/** The name of each trait. */
export type TraitNames = Readonly<Record<Trait, string>>;

/** The color of each trait, the same on the body and in its name. */
export const TRAIT_COLORS: Readonly<Record<Trait, string>> = {
	burst: "#ff7a3c",
	ward: "#ffd84a",
	embers: "#ffb03c",
	call: "#f4f0ff",
	frenzy: "#ff4a5c",
	thirst: "#ff70c8",
	mirror: "#7ae8ff",
	shadow: "#b088ff",
};

/** The names of one translator, written once and kept while the language is the same. */
const WRITTEN = new WeakMap<I18n["t"], TraitNames>();

/** What each trait is called. */
export function traitNames(t: I18n["t"]): TraitNames {
	let names = WRITTEN.get(t);
	if (names === undefined) {
		names = Object.fromEntries(
			TRAITS.map((trait) => [trait, t(`world.traits.${trait}`)]),
		) as TraitNames;
		WRITTEN.set(t, names);
	}
	return names;
}
