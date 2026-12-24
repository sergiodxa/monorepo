/**
 * The words the generated parts of the wiki are written with: the game's own names for its things, and the
 * labels only the wiki needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Language, Locale } from "~/resources/components/game/language";

import { localeFor } from "~/resources/components/game/language";
import en from "~/resources/locales/en";
import es from "~/resources/locales/es";
import wikiEn from "~/resources/locales/wiki/en";
import wikiEs from "~/resources/locales/wiki/es";

/** What a generated part of a page is written with. */
export interface Writing {
	language: Language;
	/** The game's words, by the ids of the engine. */
	game: typeof en;
	/** The wiki's own. */
	wiki: typeof wikiEn;
	/** The formats of the game for money and numbers. */
	locale: Locale;
}

/** What each language of the wiki is written with. */
export const WRITING: Readonly<Record<Language, Writing>> = {
	en: { language: "en", game: en, wiki: wikiEn, locale: localeFor("en") },
	es: { language: "es", game: es as typeof en, wiki: wikiEs, locale: localeFor("es") },
};

/** The name of something by its id in one of the game's lists, or the id while no list has it. */
export function nameIn(names: object, id: string): string {
	let name = Object.hasOwn(names, id) ? (names as Record<string, unknown>)[id] : undefined;
	return typeof name === "string" ? name : id;
}

/** A word of the game as the start of a line, since many are written for the middle of one. */
export function capitalized(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/** An id of the engine as the address of a page: `waterPump` is `water-pump`. */
export function addressOf(id: string): string {
	return id.replaceAll(/(?<=[a-z\d])(?=[A-Z])/g, "-").toLowerCase();
}

/** Items by what they have in common, in the order each is first found. */
export function grouped<Item, Key>(
	items: readonly Item[],
	keyOf: (item: Item) => Key,
): Map<Key, Item[]> {
	let groups = new Map<Key, Item[]>();
	for (let item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
	return groups;
}
