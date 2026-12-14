/**
 * `GET /og.png`: the landing's Open Graph card. The first request in a colo
 * draws it; later requests for the same revision read the colo's stored copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { OG_CACHE_CONTROL, serveOgImage } from "~/app/http/caching";
import { ogFonts } from "~/app/initializers/og-fonts";
import { renderOgImage } from "~/app/services/og-image";
import routes from "~/routes/web";

/**
 * The answer when the card cannot be drawn: a 500 with `no-store`, so the next request can
 * draw again.
 */
function undrawable(): Response {
	return new Response("The Open Graph image could not be drawn.", {
		status: 500,
		headers: {
			"content-type": "text/plain; charset=utf-8",
			"cache-control": "no-store",
		},
	});
}

/** Answers `GET /og.png` with the landing card. A face that fails to parse or a card that fails to render or encode answers 500 with `no-store`. */
export default createAction(routes.og, async (ctx) => {
	return serveOgImage(ctx.request, async () => {
		let fonts = ogFonts();
		if (isFailure(fonts)) {
			ctx.log.fail(fonts.error);
			return undrawable();
		}
		ctx.log.note("og.draw");
		let bytes = await renderOgImage(fonts.data);
		if (isFailure(bytes)) {
			ctx.log.fail(bytes.error);
			return undrawable();
		}
		return new Response(bytes.data.slice(), {
			headers: {
				"content-type": "image/png",
				"cache-control": OG_CACHE_CONTROL,
				"content-length": String(bytes.data.byteLength),
			},
		});
	});
});
