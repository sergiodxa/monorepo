/**
 * HTTP action for Encore's landing at `/apps/encore`, the Marketing URL of the app's App Store
 * listing, in the reader's language: English, Argentine Spanish or Japanese, as the app is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { STATIC_PAGE, TAGS } from "~/app/initializers/cache";
import { resolveLocale } from "~/app/services/page-locale";
import { ENCORE_LOCALES, shareLocale } from "~/config/encore";
import { EncoreLandingView } from "~/resources/views/encore/landing";
import routes from "~/routes/web";

/**
 * Renders the landing in the language `?lang=` or `Accept-Language` picks, so the response
 * varies on that header.
 *
 * @returns The landing page in the reader's language.
 */
export default createAction(routes.encore.landing, (ctx) => {
	let locale = resolveLocale(ctx.url, ctx.request.headers.get("Accept-Language"), ENCORE_LOCALES);
	ctx.cache(STATIC_PAGE, TAGS.page("/apps/encore"));
	return ctx.render(
		EncoreLandingView,
		{ locale, share: shareLocale(ctx.url) },
		{ headers: { "Content-Language": locale, Vary: "Accept-Language" } },
	);
});
