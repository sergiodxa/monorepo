/**
 * GET /client/:clientId/logo — an app's logo, public so any site can show it and cacheable
 * because it says nothing about who asked. A client whose logo is hosted elsewhere redirects
 * there, and one without a logo answers `404`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import {
	IMAGE_HEADERS,
	sharedImageHeaders,
	uploadedImageHeaders,
} from "~/app/http/responses/hosted-image";
import { IMAGE_TAGS } from "~/app/initializers/cache";
import { LOGO_CONTENT_TYPE, readLogo } from "~/app/models/logos";
import routes from "~/routes/web";

const ClientIdParamsSchema = s.object({ clientId: s.string() });

/** Answers with the logo, or where it is. */
export default createAction(routes.clientLogo, async (ctx) => {
	let { clientId } = s.parse(ClientIdParamsSchema, ctx.params);
	let client = await ctx.models.clients.find(clientId);

	if (client && client.logo_uploaded_at !== null) {
		let stored = await readLogo(client.id, ctx.request.headers.get("If-None-Match"));
		if (stored) {
			return new Response(stored.body, {
				status: stored.body ? 200 : 304,
				headers: {
					...uploadedImageHeaders(ctx.url, client.logo_uploaded_at, IMAGE_TAGS.logo(client.id)),
					"Content-Type": LOGO_CONTENT_TYPE,
					ETag: stored.etag,
				},
			});
		}
		ctx.log.warn("client.logo.object_missing", { client_id: client.id });
	}

	let external = URL.parse(client?.logo_url ?? "");
	if (client && external?.protocol === "https:") {
		return new Response(null, {
			status: 302,
			headers: { ...sharedImageHeaders(IMAGE_TAGS.logo(client.id)), Location: external.href },
		});
	}
	let headers = client ? sharedImageHeaders(IMAGE_TAGS.logo(client.id)) : IMAGE_HEADERS;
	return new Response(null, { status: 404, headers });
});
