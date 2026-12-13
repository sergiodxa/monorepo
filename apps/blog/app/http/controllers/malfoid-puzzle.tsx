/**
 * HTTP action for Malfoid Puzzle's landing at `/apps/malfoid/puzzle`, the Marketing URL of the
 * game's App Store listing, in the reader's language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { STATIC_PAGE, TAGS } from "~/app/initializers/cache";
import { resolvePageLocale } from "~/app/services/page-locale";
import { MalfoidPuzzleLandingView } from "~/resources/views/malfoid/puzzle/landing";
import routes from "~/routes/web";

/**
 * Renders the landing in English or Argentine Spanish, from `?lang=` or `Accept-Language`, so
 * the response varies on that header. The App Store call reads the listing from
 * `config/malfoid-puzzle.ts`, showing "Coming soon" until the listing is live.
 *
 * @returns The landing page in the reader's language.
 */
export default createAction(routes.malfoidPuzzle.landing, (ctx) => {
	let locale = resolvePageLocale(ctx.url, ctx.request.headers.get("Accept-Language"));
	ctx.cache(STATIC_PAGE, TAGS.page(routes.malfoidPuzzle.landing.href()));
	return ctx.render(
		MalfoidPuzzleLandingView,
		{ locale },
		{ headers: { "Content-Language": locale, Vary: "Accept-Language" } },
	);
});
