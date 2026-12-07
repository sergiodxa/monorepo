/**
 * Translator factory for code that runs with no request behind it — background jobs, queue
 * consumers, scheduled work, browser bootstraps, tests — where the middleware's per-request
 * `context.intl` does not exist. It resolves one translator per supported language and caches it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n, I18nErrorHandler, Messages, Translate } from "./i18n.js";

import { createI18n, declaredI18n } from "./i18n.js";
import { pick } from "./parser.js";

/** Options that configure a {@link Translator}. */
export interface TranslatorOptions {
	/** MessageFormat 2 bundles keyed by language. */
	resources: Readonly<Record<string, Messages>>;
	/**
	 * The languages the caller ships. A requested language resolves to the first of these its
	 * RFC 4647 Lookup reaches (`es-UY` to `es`, case-insensitively), else to {@link fallbackLanguage}.
	 */
	supportedLanguages: readonly string[];
	/**
	 * The language used when none is asked for or the asked-for one is unsupported, and the
	 * one every key missing from another language's bundle resolves through.
	 */
	fallbackLanguage: string;
	/** Receives syntax and formatting errors; without it errors are discarded. */
	onError?: I18nErrorHandler;
}

/** A translator together with the language it produces copy in. */
export interface Translation {
	/**
	 * The language the translator is bound to, always a supported one. Report or record this
	 * rather than the requested language: they differ whenever Lookup truncated the request or
	 * an unsupported one resolved to the fallback.
	 */
	locale: string;
	t: Translate;
	/** The translator {@link t} belongs to, for anything that expects one, like `IntlProvider`. */
	intl: I18n;
}

/**
 * Resolves the translation for one language synchronously, caching per resolved language. A list
 * is the user's preference order, such as the system's preferred languages or `navigator.languages`,
 * and binds the first entry the Lookup reaches.
 *
 * @param language - The language, or languages most preferred first, to translate into; defaults to the fallback.
 * @returns The translator and the language it is actually bound to.
 */
export interface Translator {
	(language?: string | readonly string[]): Translation;
}

/**
 * Creates a translator over a fixed set of bundles, for use outside a request. Translations
 * are cached by resolved language, so an unsupported language shares the fallback's, and each
 * translator keeps its cache private.
 *
 * @param options - Bundles, supported languages, and fallback; see {@link TranslatorOptions}.
 * @returns A translator that resolves one {@link Translation} per language.
 * @example let { locale, t } = createTranslator({ resources, supportedLanguages, fallbackLanguage: "en" })("es");
 */
export function createTranslator(options: TranslatorOptions): Translator {
	let translations = new Map<string, Translation>();

	return function translate(language = options.fallbackLanguage) {
		let requested = typeof language === "string" ? language : language.join(",");
		let locale = pick(options.supportedLanguages, requested) ?? options.fallbackLanguage;

		let translation = translations.get(locale);

		if (!translation) {
			let intl = declaredI18n(
				createI18n({
					locale,
					fallbackLanguage: options.fallbackLanguage,
					resources: options.resources,
					onError: options.onError,
				}),
			);
			translation = { locale, t: intl.t, intl };
			translations.set(locale, translation);
		}

		return translation;
	};
}
