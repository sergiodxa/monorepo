/**
 * HTTP handlers for the rooms of the house (`/study`, `/workshop`, …). Every room reads the
 * same house — posts, collections and outside shelves — and shows its own part of it, so a
 * new room is a config entry and a view, never a query of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { RoomSlug } from "~/config/rooms";

import { NotFoundViewModel } from "~/app/http/view-models/not-found";
import { PUBLIC_PAGE, TAGS } from "~/app/initializers/cache";
import { collectionsIn, isRoomOpen, postsIn, readHouse } from "~/app/services/house";
import { readShelves, roomHasShelves } from "~/app/services/shelves";
import { ROOMS } from "~/config/rooms";
import { RoomView } from "~/resources/views/house/room";
import { NotFoundView } from "~/resources/views/not-found";

/**
 * The handler for one room's page. A room with nothing real in it answers 404, so the house
 * never shows an empty room furnished with examples.
 *
 * @param slug The room, whose slug is also its path.
 * @returns A handler for the room's fixed route.
 * @example router.map(routes.rooms.study, lazy(() => import("./rooms").then((it) => it.roomPage("study"))))
 */
export function roomPage(slug: RoomSlug) {
	/** Serves the room's page from the house as it stands. */
	return async (ctx: AppContext): Promise<Response> => {
		let [house, shelves] = await Promise.all([readHouse(ctx.models), readShelves()]);
		let room = ROOMS[slug];

		if (!isRoomOpen(house, slug, roomHasShelves(shelves, room))) {
			return ctx.render(
				NotFoundView,
				NotFoundViewModel.page({
					title: `${room.name} is closed`,
					description: "There is nothing in this room yet. The rest of the house is open.",
					emoji: "🚪",
				}),
				{ status: 404 },
			);
		}

		ctx.cache(PUBLIC_PAGE, TAGS.postList());
		return ctx.render(RoomView, {
			room,
			posts: postsIn(house, slug),
			collections: collectionsIn(house, slug),
			shelves,
		});
	};
}
