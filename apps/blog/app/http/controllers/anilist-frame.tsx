/**
 * HTTP action for one AniList title's details, the fragment a room's title dialog loads when
 * a visitor takes a spine off a shelf. Shelves ship only their spines, so a shelf can hold
 * every title the author watched or read and each title's details arrive on demand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { enum_, object } from "remix/data-schema";
import * as coerce from "remix/data-schema/coerce";
import { createAction } from "remix/router";

import { PUBLIC_PAGE } from "~/app/initializers/cache";
import { findTitle, readShelves } from "~/app/services/shelves";
import { TitleFrameView } from "~/resources/components/house/title-details";
import routes from "~/routes/web";

/** The medium and AniList id the path names. */
const PARAMS_SCHEMA = object({
	medium: enum_(["anime", "manga"] as const),
	id: coerce.number(),
});

/**
 * Renders the title's cover, progress, synopsis and AniList link. A path naming a title no
 * shelf holds answers 404, since the fragment only ever describes the author's own lists.
 *
 * @returns HTML fragment for `GET /frames/anilist/:medium/:id`.
 */
export default createAction(routes.anilistFrame, async (ctx) => {
	let params = await validate(ctx.params, PARAMS_SCHEMA);
	if (isFailure(params)) return new Response("Not Found", { status: 404 });

	let entry = findTitle(await readShelves(), params.data.medium, params.data.id);
	if (entry === null) return new Response("Not Found", { status: 404 });

	ctx.cache(PUBLIC_PAGE);
	return ctx.render(TitleFrameView, { entry }, { headers: { "X-Robots-Tag": "noindex" } });
});
