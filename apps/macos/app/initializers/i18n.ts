/**
 * The app's languages and message bundles, in one place so the request middleware, the
 * hydrated islands and the code answering macOS events read the same copy. Text outside a
 * request follows the Mac's language, read once at launch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translation } from "@sdxc/i18n";

import * as language from "@sdxc/desktop/macos/language";
import { createTranslator } from "@sdxc/i18n";
import { isSuccess } from "@sdxc/result";

import en from "~/resources/locales/en";
import es from "~/resources/locales/es";

/** The languages a page, a notice or a native prompt renders in. */
export const SUPPORTED_LANGUAGES: string[] = ["en", "es"];

/** The language that answers a request asking for none the app speaks, and any key a bundle lacks. */
export const FALLBACK_LANGUAGE = "en";

declare module "@sdxc/i18n" {
	/** Types every translator's keys and values by the English bundle, which Spanish mirrors. */
	interface I18nTypes {
		messages: typeof en;
	}
}

/** The message bundles, one per supported language. */
export const RESOURCES = { en, es };

/**
 * Translates into a given language, binding a regional tag to its supported language and
 * anything unsupported to English: `translate("es-MX").t("home.heading")`.
 */
export const translate = createTranslator({
	resources: RESOURCES,
	supportedLanguages: SUPPORTED_LANGUAGES,
	fallbackLanguage: FALLBACK_LANGUAGE,
});

/**
 * The translation for the Mac's preferred languages, for text macOS shows
 * outside a request: notifications, the widget, menu labels and Shortcuts replies. English
 * when macOS does not answer, such as in a test.
 */
export async function systemTranslation(): Promise<Translation> {
	let languages = await language.preferredLanguages();
	return translate(isSuccess(languages) ? languages.data : FALLBACK_LANGUAGE);
}
