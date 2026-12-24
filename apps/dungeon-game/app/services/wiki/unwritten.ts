/**
 * The pages the enemies' texts link to that nobody has written yet, by the name each language links them
 * with. Writing one takes it off the list, and a test keeps the list equal to what the links ask for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Language } from "~/app/services/play/language";

import { STRATA } from "~/app/services/game/world/types";

import { WORDS } from "./words";

/** The names of the mechanics, in each language. */
const MECHANICS: Readonly<Record<Language, ReadonlyArray<string>>> = {
	en: ["Fire", "Poison", "Shield", "Slowness", "Stamina", "Well-timed block"],
	es: ["Fuego", "Veneno", "Escudo", "Lentitud", "Aguante", "Bloqueo a tiempo"],
};

/** The names of the pages still to be written in a language: the strata, the Abyss and the mechanics. */
export function unwrittenIn(language: Language): string[] {
	let { strata } = WORDS[language].game.story;
	return [...[...STRATA, "abyss" as const].map((id) => strata[id].name), ...MECHANICS[language]];
}
