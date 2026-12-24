/**
 * `GET /images/buildings/:building.svg`: a building as the map draws it, for its page in the wiki. A day in
 * the visitor's cache is all it needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { buildingPicture } from "~/resources/art/building-picture";
import routes from "~/routes/web";

/** Which picture an address names. */
const PICTURE = s.object({
	building: s.string().refine((id) => Object.hasOwn(BUILDING_TYPES, id), "A type of building"),
});

/** A day, in seconds: a drawing that changes reaches the wiki the day after its deploy. */
const CACHE_SECONDS = 86_400;

/** Answers the picture, or 404 for a building the game lacks. */
export default createAction(routes.buildingPicture, async (ctx) => {
	let picture = await validate(ctx.params, PICTURE);
	if (isFailure(picture)) return new Response("Not Found", { status: 404 });

	return new Response(buildingPicture(picture.data.building), {
		headers: {
			"content-type": "image/svg+xml",
			"cache-control": `public, max-age=${CACHE_SECONDS}`,
		},
	});
});
