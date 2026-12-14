/**
 * Which browser sent the request, read from the product tokens it appends. The
 * rules are ordered so a browser that borrows another's tokens is claimed by its
 * own rule first, which is what keeps Edge, Opera and Samsung out of Chrome.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Browser, BrowserName } from "./types.js";

/**
 * The browser built into a Samsung Tizen television, which names no browser: after the platform
 * it writes only its Chromium build and the Tizen release, as `94.0.4606.31/7.0 TV Safari/537.36`.
 * It carries no version of its own, so it reads with a `null` version.
 */
export const TIZEN_TV_BROWSER = /\bTizen\b.*\b\d+(?:\.\d+){3}\/[\d.]+ TV\b/;

/**
 * A browser and the token that proves it, capturing the version it carries. The pattern runs only
 * on a string containing `token`, a literal every match of it contains, so a header skips the
 * rules for browsers it never names at the cost of one substring search each.
 */
interface BrowserRule {
	name: BrowserName;
	token: string;
	pattern: RegExp;
}

/**
 * Read in order, first match winning, before {@link BASE_BROWSERS}. A browser built on Chromium
 * keeps the `Chrome` token and every WebKit-descended browser keeps `Safari`, so the
 * distinguishing token has to be tried before the inherited one.
 */
const BRANDED_BROWSERS: BrowserRule[] = [
	{ name: "Edge", token: "Edg", pattern: /\b(?:Edge|EdgA|EdgiOS|Edg)\/([\d.]+)/ },
	{ name: "Opera", token: "OP", pattern: /\b(?:OPR|OPiOS|OPT)\/([\d.]+)/ },
	{ name: "Opera", token: "Opera", pattern: /\bOpera\/[\d.]+.*\bVersion\/([\d.]+)/ },
	{ name: "Opera", token: "Opera", pattern: /\bOpera[ /]([\d.]+)/ },
	{ name: "Vivaldi", token: "Vivaldi/", pattern: /\bVivaldi\/([\d.]+)/ },
	{ name: "Yandex Browser", token: "YaBrowser/", pattern: /\bYaBrowser\/([\d.]+)/ },
	{ name: "Samsung Internet", token: "SamsungBrowser/", pattern: /\bSamsungBrowser\/([\d.]+)/ },
	{ name: "Samsung Internet", token: "Tizen", pattern: TIZEN_TV_BROWSER },
	{ name: "UC Browser", token: "UCBrowser/", pattern: /\bUCBrowser\/([\d.]+)/ },
	{ name: "DuckDuckGo", token: "D", pattern: /\b(?:DuckDuckGo|Ddg)\/([\d.]+)/ },
	{ name: "Silk", token: "Silk/", pattern: /\bSilk\/([\d.]+)/ },
	{ name: "Firefox", token: "F", pattern: /\b(?:Firefox|FxiOS)\/([\d.]+)/ },
	{ name: "Chrome", token: "CriOS/", pattern: /\bCriOS\/([\d.]+)/ },
	{ name: "Chromium", token: "Chromium/", pattern: /\bChromium\/([\d.]+)/ },
];

/**
 * A literal every {@link BRANDED_BROWSERS} token contains, so the plain Chrome, Safari and
 * Internet Explorer headers most traffic sends skip those rules in one search.
 */
const BRANDED_HINT =
	/Edg|OP|Opera|Vivaldi|YaBrowser|SamsungBrowser|Tizen|UCBrowser|DuckDuckGo|Ddg|Silk|Firefox|FxiOS|CriOS|Chromium/;

/** The browsers whose tokens the branded ones inherit, read in order once those all decline. */
const BASE_BROWSERS: BrowserRule[] = [
	{ name: "Chrome", token: "Chrome/", pattern: /\b(?:Headless)?Chrome\/([\d.]+)/ },
	{ name: "Safari", token: "Version/", pattern: /\bVersion\/([\d.]+).*\bSafari\// },
	{ name: "Safari", token: "Safari/", pattern: /\bSafari\/([\d.]+)/ },
	{ name: "Internet Explorer", token: "MSIE ", pattern: /\bMSIE ([\d.]+)/ },
	{ name: "Internet Explorer", token: "rv:", pattern: /\bTrident\/[\d.]+;.*\brv:([\d.]+)/ },
];

/**
 * Name the browser behind a user agent string and the version it reports.
 *
 * @param userAgent - The raw `User-Agent` header value.
 * @returns The browser, with `null` in both fields when no rule claims the string.
 */
export function detectBrowser(userAgent: string): Browser {
	if (BRANDED_HINT.test(userAgent)) {
		let browser = firstMatch(BRANDED_BROWSERS, userAgent);
		if (browser !== null) return browser;
	}

	return firstMatch(BASE_BROWSERS, userAgent) ?? { name: null, version: null };
}

/** The browser of the first rule in `rules` that claims `userAgent`, `null` when none does. */
function firstMatch(rules: BrowserRule[], userAgent: string): Browser | null {
	for (let rule of rules) {
		if (!userAgent.includes(rule.token)) continue;
		let match = rule.pattern.exec(userAgent);
		if (match === null) continue;
		return { name: rule.name, version: match[1] ?? null };
	}

	return null;
}
