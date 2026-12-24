/**
 * `GET /images/items/:item.png`: something a character carries, casts or prays to, painted from the icons of
 * the game for its page in the wiki. A day in the visitor's cache is all it needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { drawItem } from "~/app/services/wiki/item-pictures";
import routes from "~/routes/web";

/** A day, in seconds: a drawing that changes reaches the wiki the day after its deploy. */
const CACHE_SECONDS = 86_400;

/** Answers the picture, or 404 for a name without one. */
export default createAction(routes.itemPicture, async (ctx) => {
	let { item } = ctx.params;
	let pixels = drawItem(item);
	if (pixels === null) return new Response("Not Found", { status: 404 });

	let file = await encode(pixels, { thread: false }).bytes();
	if (isFailure(file)) {
		ctx.log.fail(file.error, { picture: { item } });
		return new Response("Internal Server Error", { status: 500 });
	}
	return new Response(file.data, {
		headers: {
			"content-type": "image/png",
			"cache-control": `public, max-age=${CACHE_SECONDS}`,
		},
	});
});
