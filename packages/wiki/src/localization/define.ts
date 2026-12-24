/**
 * Defines a language for the wiki's interface. An app adds one the package does not ship, and a missing
 * key or a value English does not provide fails to compile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LocaleMessages, Messages, Translate } from "@sdxc/i18n";
import type { MessageParams } from "@sdxc/messageformat";

import { createI18n } from "@sdxc/i18n";

import type { ENGLISH } from "./messages.js";

/** Every message of the interface, in any language. */
export interface WikiMessages extends LocaleMessages<typeof ENGLISH> {}

/** A language the wiki's interface can be shown in. */
export interface WikiLocalization {
	/** A BCP 47 code: the language's address prefix, folder name and `lang`. */
	readonly code: string;
	readonly messages: WikiMessages;
}

/** Formats a message of the interface in one language. */
export type WikiTranslate = Translate<typeof ENGLISH>;

/** The variables `Text` reads that the English message does not provide. */
type UnknownVariable<English, Text> = Exclude<
	keyof MessageParams<Text & string>,
	keyof MessageParams<English & string>
>;

/** `Text` when English provides every variable it reads, and a type naming the others when not. */
type CheckedText<English, Text> = [UnknownVariable<English, Text>] extends [never]
	? Text
	: { unknownVariable: UnknownVariable<English, Text> };

/** The type `Messages` must have to stand beside the English ones. */
type Checked<English, Messages> = {
	readonly [Key in keyof English]: Key extends keyof Messages
		? English[Key] extends string
			? CheckedText<English[Key], Messages[Key]>
			: Checked<English[Key], Messages[Key]>
		: English[Key] extends string
			? string
			: LocaleMessages<English[Key]>;
};

/**
 * @param code - The language's BCP 47 code
 * @param messages - Every message, reading only the values its English one does
 * @returns A language for the wiki's `language` or `translations`
 * @example let ja = localization("ja", { page: { contents: "目次", … }, … });
 */
export function localization<const Text extends WikiMessages>(
	code: string,
	messages: Text & Checked<typeof ENGLISH, Text>,
): WikiLocalization {
	return { code, messages };
}

/**
 * @param language - The language to format messages in
 * @returns A translator independent of the app's own, so the wiki's keys stay out of the app's; it
 *   compiles each message once, so a wiki keeps one per language
 */
export function wikiTranslate(language: WikiLocalization): WikiTranslate {
	let resources: Record<string, Messages> = { [language.code]: { ...language.messages } };
	let i18n = createI18n({ locale: language.code, fallbackLanguage: language.code, resources });
	return i18n.t as WikiTranslate;
}
