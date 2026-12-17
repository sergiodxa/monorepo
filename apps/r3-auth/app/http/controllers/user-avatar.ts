/**
 * `GET /user/:username/avatar` — a person's picture at an address that never changes: the one
 * hosted here, a redirect to the one hosted elsewhere, or a gradient. Anybody can read it,
 * since apps show it to their own visitors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { conditional, etag } from "@sdxc/http/cache";
import { unwrap } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import {
	IMAGE_HEADERS,
	sharedImageHeaders,
	uploadedImageHeaders,
} from "~/app/http/responses/hosted-image";
import { UsernameParamsSchema } from "~/app/http/validators/username";
import { IMAGE_TAGS } from "~/app/initializers/cache";
import { AVATAR_CONTENT_TYPE, readAvatar } from "~/app/models/avatars";
import { drawDefaultPicture } from "~/app/services/default-picture";
import routes from "~/routes/web";

/** An SVG opened on its own is a document, so it is allowed to load and run nothing. */
const DRAWING_HEADERS = {
	"Content-Type": "image/svg+xml",
	"Content-Security-Policy": "default-src 'none'",
};

/** Answers with the picture; only a username nobody has is a `404`. */
export default createAction(routes.userAvatar, async (ctx) => {
	let { username } = s.parse(UsernameParamsSchema, ctx.params);
	let subject = await ctx.models.subjects.findByUsername(username);
	if (!subject) return new Response(null, { status: 404, headers: IMAGE_HEADERS });

	let tag = IMAGE_TAGS.picture(subject.id);
	if (subject.avatar_uploaded_at !== null) {
		let stored = await readAvatar(subject.id, ctx.request.headers.get("If-None-Match"));
		if (stored) {
			return new Response(stored.body, {
				status: stored.body ? 200 : 304,
				headers: {
					...uploadedImageHeaders(ctx.url, subject.avatar_uploaded_at, tag),
					"Content-Type": AVATAR_CONTENT_TYPE,
					ETag: stored.etag,
				},
			});
		}
		ctx.log.warn("user.avatar.object_missing", { subject_id: subject.id });
	}

	let external = URL.parse(subject.avatar);
	if (external?.protocol === "https:") {
		return new Response(null, {
			status: 302,
			headers: { ...sharedImageHeaders(tag), Location: external.href },
		});
	}

	let drawing = await drawDefaultPicture(subject);
	let version = unwrap(await etag(drawing));
	return await conditional(
		ctx.request,
		new Response(drawing, {
			headers: { ...sharedImageHeaders(tag), ...DRAWING_HEADERS, ETag: version },
		}),
	);
});
