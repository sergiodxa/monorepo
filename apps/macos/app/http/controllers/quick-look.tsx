/**
 * The Quick Look button beside Show in Finder: previews the last exported file in the
 * system Quick Look panel, over the window, and comes back home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { quickLookExport } from "~/app/services/transfer";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Previews the last export and comes back home, saying why when Quick Look refused. */
export default createAction(routes.quickLook, async (ctx) => {
	let notice = await quickLookExport(ctx.session, ctx.intl);
	if (notice !== undefined) flashNotice(ctx.session, notice);
	return redirectTo(ctx.request, routes.home.index.href());
});
