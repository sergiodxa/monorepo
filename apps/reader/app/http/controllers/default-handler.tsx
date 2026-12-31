/**
 * Default request handler. It renders the translated 404 document for any request that
 * matches no route, so an unmapped URL answers with the app's own page rather than a bare
 * framework error.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RequestContext } from "remix/router";

import DocumentLayout from "~/resources/layouts/document";
import PageNotFound from "~/resources/views/not-found";

/** Renders the 404 document for unmatched routes. */
export default function defaultHandler(
	ctx: Pick<RequestContext, "assets" | "render" | "intl" | "locale">,
) {
	let title = ctx.intl.t("notFound.title");
	let description = ctx.intl.t("notFound.description");

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={title} description={description} locale={ctx.locale}>
			<PageNotFound intl={ctx.intl} />
		</DocumentLayout>,
		{ status: 404 },
	);
}
