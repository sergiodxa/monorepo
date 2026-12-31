/**
 * The page a support visitor reads when they open something the reader did not allow. It is
 * rendered by the guard that refuses them, so it says the limit is the visit's and leads back,
 * instead of looking like a missing page or a broken account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RequestContext } from "remix/router";

import { isFrameRequest } from "~/app/http/frames";
import DocumentLayout from "~/resources/layouts/document";
import VisitRefused from "~/resources/views/visit-refused";

/**
 * Renders the refusal as a 403. A section of a page the visit can open renders as nothing
 * instead, so the page shows what was allowed with no error where the rest would be.
 *
 * @param person - How the visited reader is named on the page
 */
export default async function visitRefused(ctx: RequestContext, person: string): Promise<Response> {
	if (ctx.method === "GET" && isFrameRequest(ctx.request)) {
		return new Response("", { headers: { "content-type": "text/html; charset=utf-8" } });
	}

	let title = ctx.intl.t("visit.refused.title");

	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={title} locale={ctx.locale}>
			<VisitRefused intl={ctx.intl} person={person} />
		</DocumentLayout>,
		{ status: 403 },
	);
}
