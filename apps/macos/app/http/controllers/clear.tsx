/**
 * The Delete all… button: a native alert asks first, and only Delete All removes the
 * notes. Cancel, or an empty list, comes back without a notice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { clearNotes } from "~/app/services/transfer";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Deletes every note once confirmed and comes back home. */
export default createAction(routes.clear, async (ctx) => {
	let notice = await clearNotes(ctx.notes, ctx.intl);
	if (notice !== undefined) flashNotice(ctx.session, notice);
	return redirectTo(ctx.request, routes.home.index.href());
});
