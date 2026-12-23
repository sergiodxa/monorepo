/**
 * The player's language, chosen from the ones their browser asks for, and the translator every text of
 * the game goes through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { createI18n } from "@sdxc/i18n";

import en from "~/resources/locales/en";
import es from "~/resources/locales/es";

declare module "@sdxc/i18n" {
	interface I18nTypes {
		messages: typeof en;
	}
}

/** The languages the game is written in; the first is the fallback. */
export const LANGUAGES = ["en", "es"] as const;

/** One of the game's languages. */
export type Language = (typeof LANGUAGES)[number];

/** Each language as its own speakers write it, so a player finds theirs whichever one is in use. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = { en: "English", es: "Español" };

const RESOURCES = { en, es };

/** The first of the browser's languages the game speaks, whatever its region, or English. */
export function chooseLanguage(preferred: ReadonlyArray<string>): Language {
	for (let tag of preferred) {
		let primary = tag.toLowerCase().split("-")[0];
		let known = LANGUAGES.find((language) => language === primary);
		if (known !== undefined) return known;
	}
	return "en";
}

/** The translator of a language. */
export function translatorFor(language: Language): I18n["t"] {
	return createI18n({ locale: language, fallbackLanguage: "en", resources: RESOURCES }).t;
}
