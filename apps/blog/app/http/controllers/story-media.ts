/**
 * HTTP action serving story covers and chapter images from the story media bucket. A stored
 * file never changes under its name, since each upload gets a new id, so browsers and the
 * edge keep it for a year.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import { StoryMediaParamsSchema } from "~/app/http/validators/stories";
import { storyMediaKey } from "~/app/services/stories/media";
import routes from "~/routes/web";

/** Serves the image's bytes with its type; an unknown name answers a plain 404. */
export default createAction(routes.storyMedia, async (ctx) => {
	let params = await validate({ file: ctx.params.file }, StoryMediaParamsSchema);
	if (isFailure(params)) return new Response("Not found", { status: 404 });
	let object = await env.STORY_MEDIA.get(storyMediaKey(params.data.file));
	if (object === null) return new Response("Not found", { status: 404 });
	return new Response(object.body, {
		headers: {
			"Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
			"Cache-Control": "public, max-age=31536000, immutable",
			ETag: object.httpEtag,
		},
	});
});
