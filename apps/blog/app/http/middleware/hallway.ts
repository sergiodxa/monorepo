/**
 * Publishes which rooms furnished by outside shelves (AniList, Apple Music) have something to
 * show, so the hallway on every page links to them exactly when their door would open. Only
 * a page view pays for the snapshot read; feeds, assets and machine requests pass through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { createContextKey } from "remix/router";

import type { RoomSlug } from "~/config/rooms";

import { currentRequest } from "~/app/http/current-request";
import { readShelves, roomHasShelves } from "~/app/services/shelves";
import { ROOM_SLUGS, ROOMS } from "~/config/rooms";

const HALLWAY_KEY = createContextKey<ReadonlyArray<RoomSlug>>();

/**
 * Whether a request is someone opening a page, the only response that draws the hallway.
 *
 * @param request The incoming request.
 */
function isPageView(request: Request): boolean {
	return request.method === "GET" && (request.headers.get("Accept") ?? "").includes("text/html");
}

/** Creates the middleware; it sits in the router's chain after the async context. */
export default function hallway(): Middleware {
	return async (ctx, next) => {
		if (!isPageView(ctx.request)) return next();
		let shelves = await readShelves();
		ctx.set(
			HALLWAY_KEY,
			ROOM_SLUGS.filter(
				(slug) => ROOMS[slug].integrations.length > 0 && roomHasShelves(shelves, ROOMS[slug]),
			),
		);
		return next();
	};
}

/**
 * The shelf-furnished rooms this request's page links to, or none outside a page view, such
 * as a test rendering one view, whose hallway then lists the rooms the author's posts furnish.
 */
export function readHallway(): ReadonlyArray<RoomSlug> {
	let ctx = currentRequest();
	return ctx?.has(HALLWAY_KEY) ? (ctx.get(HALLWAY_KEY) ?? []) : [];
}
