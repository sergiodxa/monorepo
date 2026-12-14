/**
 * Which engine rendered the page, which is a different question from which
 * browser asked: a Chromium browser announces itself by its own name while
 * every browser on iOS renders through WebKit whatever name it carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Engine, EngineName } from "./types.js";

import { TIZEN_TV_BROWSER } from "./browser.js";

/**
 * An engine, the token that proves it, and where its version is written when
 * that is somewhere other than the proving token's own capture group. The
 * pattern runs only on a string containing `token`, a literal every match holds.
 */
interface EngineRule {
	name: EngineName;
	token?: string;
	pattern: RegExp;
	version?: RegExp;
}

/** The build number every WebKit-descended engine reports, Blink included. */
const WEBKIT_VERSION = /\bAppleWebKit\/([\d.]+)/;

/**
 * The engines whose own token outranks the WebKit family's, read in order before
 * {@link WEBKIT_ENGINES}, since a legacy Edge or Firefox header also names WebKit or Chrome.
 */
const LEGACY_ENGINES: EngineRule[] = [
	{ name: "Trident", token: "Trident/", pattern: /\bTrident\/([\d.]+)/ },
	{ name: "EdgeHTML", token: "Edge/", pattern: /\bEdge\/([\d.]+)/ },
	{ name: "Presto", token: "Presto/", pattern: /\bPresto\/([\d.]+)/ },
	{ name: "Gecko", token: "Gecko/", pattern: /\brv:([\d.]+).*\bGecko\// },
];

/** A literal every {@link LEGACY_ENGINES} token contains, so a Blink or WebKit header skips them in one search. */
const LEGACY_HINT = /Trident\/|Edge\/|Presto\/|Gecko\//;

/**
 * Read in order, first match winning. The Chromium tokens are tested before
 * `AppleWebKit` because a Blink user agent carries both, while the browsers
 * Apple's platform requires to use WebKit carry only the second.
 */
const WEBKIT_ENGINES: EngineRule[] = [
	{
		name: "Blink",
		pattern:
			/\b(?:Chrome|HeadlessChrome|Chromium|Edg|OPR|SamsungBrowser|YaBrowser|Vivaldi)\/[\d.]+/,
		version: WEBKIT_VERSION,
	},
	{ name: "Blink", token: "Tizen", pattern: TIZEN_TV_BROWSER, version: WEBKIT_VERSION },
	{ name: "WebKit", token: "AppleWebKit/", pattern: WEBKIT_VERSION },
];

/**
 * Name the engine behind a user agent string and the version it reports.
 *
 * @param userAgent - The raw `User-Agent` header value.
 * @returns The engine, with `null` in both fields when no rule claims the string.
 */
export function detectEngine(userAgent: string): Engine {
	if (LEGACY_HINT.test(userAgent)) {
		let engine = firstMatch(LEGACY_ENGINES, userAgent);
		if (engine !== null) return engine;
	}

	return firstMatch(WEBKIT_ENGINES, userAgent) ?? { name: null, version: null };
}

/** The engine of the first rule in `rules` that claims `userAgent`, `null` when none does. */
function firstMatch(rules: EngineRule[], userAgent: string): Engine | null {
	for (let rule of rules) {
		if (rule.token !== undefined && !userAgent.includes(rule.token)) continue;
		let match = rule.pattern.exec(userAgent);
		if (match === null) continue;
		if (rule.version !== undefined) match = rule.version.exec(userAgent);
		return { name: rule.name, version: match?.[1] ?? null };
	}

	return null;
}
