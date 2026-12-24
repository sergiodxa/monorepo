/**
 * Checks what configures a wiki while the app starts, where a mistake stops a deploy instead of
 * answering wrong addresses to readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WikiOptions } from "../contracts.js";

/** `/`, or segments of the characters a path holds unencoded, none of them only dots. */
const FIXED_PATH = /^(\/|(\/(?!\.+(\/|$))[\w.~-]+)+\/?)$/;

/** Whether a code is a well-formed BCP 47 one. */
function isLanguageCode(code: string): boolean {
	try {
		return Intl.getCanonicalLocales(code).length === 1;
	} catch {
		return false;
	}
}

/**
 * @param options - What the app configures its wiki with
 * @throws TypeError naming the option to correct
 */
export function checkOptions(options: WikiOptions): void {
	if (!FIXED_PATH.test(options.base)) {
		throw new TypeError(
			`The wiki's base must be a fixed path such as "/wiki" or "/", with no route pattern in it: ${JSON.stringify(options.base)}`,
		);
	}

	let seen = new Set<string>();
	for (let { code } of [options.language, ...(options.translations ?? [])]) {
		if (!isLanguageCode(code)) {
			throw new TypeError(`The wiki has a language with an invalid code: ${JSON.stringify(code)}`);
		}
		if (seen.has(code.toLowerCase())) {
			throw new TypeError(
				`The wiki has the language ${JSON.stringify(code)} more than once in "language" and "translations"`,
			);
		}
		seen.add(code.toLowerCase());
	}
}
