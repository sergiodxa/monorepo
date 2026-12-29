/**
 * The words of the generated pages: the game's own names for what it has, with the wiki's labels, and how
 * a page names and links an enemy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "~/app/services/game/magic/spells";
import type { FoeSpecies } from "~/app/services/game/types";
import type { Language } from "~/app/services/play/language";

import en from "~/resources/locales/en";
import es from "~/resources/locales/es";
import wikiEn from "~/resources/locales/wiki/en";
import wikiEs from "~/resources/locales/wiki/es";

/** Everything a page is written with in one language. */
export interface Words {
	game: typeof en | typeof es;
	wiki: typeof wikiEn;
}

/** What a generated part of a page is written with. */
export interface Writing {
	words: Words;
	language: Language;
}

/** The words of each language of the wiki. */
export const WORDS: Readonly<Record<Language, Words>> = {
	en: { game: en, wiki: wikiEn },
	es: { game: es, wiki: wikiEs },
};

/** Writes a name as a title, since the game's texts have most of them inside a sentence. */
export function capitalized(name: string): string {
	return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The title of an enemy's page. */
export function titleOf({ game }: Words, species: FoeSpecies): string {
	return capitalized(game.economy.species[species].one);
}

/** The title of a spell's page, which tells it from the enemy of the same name when there is one. */
export function spellTitleOf(words: Words, id: SpellId): string {
	let { name } = words.game.magic.spells[id];
	let isShared = Object.values(words.game.economy.species).some(
		({ one }) => one.toLowerCase() === name.toLowerCase(),
	);
	return isShared ? words.wiki.spell.titled.replace("{name}", name) : name;
}

/** The name of several of them, which links may use too. */
export function pluralOf({ game }: Words, species: FoeSpecies): string {
	return capitalized(game.economy.species[species].many);
}

/** A link to an enemy's page. */
export function linkTo(words: Words, species: FoeSpecies): string {
	return `[[${titleOf(words, species)}]]`;
}

/** A number as a page prints it: two decimals at most, without what floating point leaves behind. */
export function rounded(value: number): number {
	return Number(value.toFixed(2));
}

/** A number as a language writes it, with two decimals at most. */
export function written(value: number, language: Language): string {
	return new Intl.NumberFormat(language).format(rounded(value));
}
