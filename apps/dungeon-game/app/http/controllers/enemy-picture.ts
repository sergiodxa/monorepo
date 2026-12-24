/**
 * `GET /images/enemies/:species/:posture.png`: an enemy painted from the drawings of the game, for its page
 * in the wiki. Painting takes a few milliseconds, so a day in the visitor's cache is all it needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { SPECIES } from "~/app/services/game/types";
import { drawPortrait, POSTURES, posturesOf } from "~/app/services/wiki/portraits";
import routes from "~/routes/web";

/** Which picture an address names. */
const PICTURE = s.object({ species: s.enum_(SPECIES), posture: s.enum_(POSTURES) });

/** A day, in seconds: a drawing that changes reaches the wiki the day after its deploy. */
const CACHE_SECONDS = 86_400;

/** Answers the picture, or 404 for an enemy or a posture without one. */
export default createAction(routes.enemyPicture, async (ctx) => {
	let picture = await validate(ctx.params, PICTURE);
	if (isFailure(picture)) return new Response("Not Found", { status: 404 });

	let { posture, species } = picture.data;
	if (!posturesOf(species).includes(posture)) return new Response("Not Found", { status: 404 });

	let file = await encode(drawPortrait(species, posture), { thread: false }).bytes();
	if (isFailure(file)) {
		ctx.log.fail(file.error, { picture: { species, posture } });
		return new Response("Internal Server Error", { status: 500 });
	}
	return new Response(file.data, {
		headers: {
			"content-type": "image/png",
			"cache-control": `public, max-age=${CACHE_SECONDS}`,
		},
	});
});
