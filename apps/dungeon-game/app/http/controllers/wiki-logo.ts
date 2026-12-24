/**
 * `GET /images/wiki/logo.png`: the wiki's logo, painted from the letters of the game's title, so both change
 * together. A day in the visitor's cache is all it needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { drawWikiLogo } from "~/resources/art/wiki-logo";
import routes from "~/routes/web";

/** A day, in seconds: a logo that changes reaches every reader the day after its deploy. */
const CACHE_SECONDS = 86_400;

/** Answers the logo, or 500 when it cannot be written as a PNG. */
export default createAction(routes.wikiLogo, async (ctx) => {
	let file = await encode(drawWikiLogo(), { thread: false }).bytes();
	if (isFailure(file)) {
		ctx.log.fail(file.error, { picture: "wiki-logo" });
		return new Response("Internal Server Error", { status: 500 });
	}
	return new Response(file.data, {
		headers: {
			"content-type": "image/png",
			"cache-control": `public, max-age=${CACHE_SECONDS}`,
		},
	});
});
