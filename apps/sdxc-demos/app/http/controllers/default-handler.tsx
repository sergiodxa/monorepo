/**
 * Default request handler. Renders the 404 document for any request that matches no
 * route, so an unmapped URL answers with the site's own page rather than a bare
 * framework error.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { RenderFunction } from "remix/middleware/render";

import { NOINDEX } from "~/app/initializers/seo";
import DocumentLayout from "~/resources/layouts/document";
import NotFoundView from "~/resources/views/not-found";

/**
 * Renders the 404 document for unmatched routes. Takes only the members it reads, since the
 * router infers its context from the very options this handler is passed in.
 */
export default function defaultHandler(ctx: { render: RenderFunction; assets: DocumentAssets }) {
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title="Not found — sdxc"
			description="The requested page does not exist."
			robots={NOINDEX}
		>
			<NotFoundView />
		</DocumentLayout>,
		{ status: 404 },
	);
}
