/**
 * HTTP action for `/`, the Foyer: the house's doors over "Around the house lately". Data
 * loading lives in the feed model and the house service and view-shaping in the feed view
 * model, keeping the handler on request orchestration alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { FeedViewModel } from "~/app/http/view-models/feed";
import { NEGOTIATED_ACTIVITY, PUBLIC_PAGE, TAGS } from "~/app/initializers/cache";
import { Feed } from "~/app/models/feed";
import { siteActor } from "~/app/services/activitypub";
import { isRoomOpen, readHouse } from "~/app/services/house";
import { readShelves, roomHasShelves } from "~/app/services/shelves";
import { ROOM_SLUGS, ROOMS } from "~/config/rooms";
import { FeedView } from "~/resources/views/feed";
import routes from "~/routes/web";

/**
 * Handles the `/feed` route. The repository and view-model layers are the source of truth
 * for feed semantics, so this controller renders the activity exactly as they order it.
 *
 * @returns HTML response for the feed page, or the actor document.
 */
export default createAction(routes.feed, async function feedController(ctx) {
	let actor = await ctx.activityPub.respond(ctx.request, siteActor(), {
		cache: NEGOTIATED_ACTIVITY,
	});
	if (actor) return actor;

	let [activity, house, shelves] = await Promise.all([
		Feed.listActivity(ctx.models),
		readHouse(ctx.models),
		readShelves(),
	]);
	let page = FeedViewModel.index(activity);
	let open = ROOM_SLUGS.filter((slug) =>
		isRoomOpen(house, slug, roomHasShelves(shelves, ROOMS[slug])),
	);

	ctx.cache(PUBLIC_PAGE, TAGS.postList());

	return ctx.render(
		FeedView,
		{
			activity: page.activity,
			lately: FeedViewModel.lately(page.activity, shelves.anilist?.activity ?? []),
			house,
			shelves,
			open,
		},
		{ headers: { Vary: "Accept" } },
	);
});
