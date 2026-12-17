/**
 * `GET /user/:username/avatar` — a person's picture at an address that never changes: the one
 * hosted here, a redirect to the one hosted elsewhere, or their initials. Anybody can read it,
 * since apps show it to their own visitors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { conditional, etag } from "@sdxc/http/cache";
import { unwrap } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { UsernameParamsSchema } from "~/app/http/validators/username";
import { AVATAR_CONTENT_TYPE, readAvatar } from "~/app/models/avatars";
import { drawDefaultPicture } from "~/app/services/default-picture";
import routes from "~/routes/web";

/**
 * Other sites may show the picture, its type is only what is declared, and a copy lasts five
 * minutes, so a replacement shows up everywhere soon.
 */
const PICTURE_HEADERS = {
	"Cache-Control": "public, max-age=300",
	"Cross-Origin-Resource-Policy": "cross-origin",
	"X-Content-Type-Options": "nosniff",
};

/** An SVG opened on its own is a document, so it is allowed to load and run nothing. */
const DRAWING_HEADERS = {
	...PICTURE_HEADERS,
	"Content-Type": "image/svg+xml",
	"Content-Security-Policy": "default-src 'none'",
};

/** Answers with the picture; only a username nobody has is a `404`. */
export default createAction(routes.userAvatar, async (ctx) => {
	let { username } = s.parse(UsernameParamsSchema, ctx.params);
	let subject = await ctx.models.subjects.findByUsername(username);
	if (!subject) return new Response(null, { status: 404, headers: PICTURE_HEADERS });

	if (subject.avatar_uploaded_at !== null) {
		let stored = await readAvatar(subject.id, ctx.request.headers.get("If-None-Match"));
		if (stored) {
			return new Response(stored.body, {
				status: stored.body ? 200 : 304,
				headers: { ...PICTURE_HEADERS, "Content-Type": AVATAR_CONTENT_TYPE, ETag: stored.etag },
			});
		}
		ctx.log.warn("user.avatar.object_missing", { subject_id: subject.id });
	}

	let external = URL.parse(subject.avatar);
	if (external?.protocol === "https:") {
		return new Response(null, {
			status: 302,
			headers: { ...PICTURE_HEADERS, Location: external.href },
		});
	}

	let drawing = await drawDefaultPicture(subject);
	let tag = unwrap(await etag(drawing));
	return await conditional(
		ctx.request,
		new Response(drawing, { headers: { ...DRAWING_HEADERS, ETag: tag } }),
	);
});
