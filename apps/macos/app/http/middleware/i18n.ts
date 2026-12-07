/**
 * The request's language and translator. WebKit sends the Mac's preferred languages as
 * `Accept-Language`, so pages follow the system language; `?lng=` overrides it for one
 * request. Handlers read `ctx.locale` and `ctx.intl`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import i18nMiddleware from "@sdxc/i18n/middleware";

import { FALLBACK_LANGUAGE, RESOURCES, SUPPORTED_LANGUAGES } from "~/app/initializers/i18n";

/** The language middleware, ordered after the session so a stored `lng` choice is read live. */
export default function i18n(): Middleware {
	return i18nMiddleware({
		detection: { supportedLanguages: SUPPORTED_LANGUAGES, fallbackLanguage: FALLBACK_LANGUAGE },
		resources: RESOURCES,
	});
}
