/**
 * The Export… button: a save panel picks where, and the notes are written there as a
 * Markdown list. Cancelling the panel comes back without a notice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { exportNotes } from "~/app/services/transfer";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Exports the notes and comes back home, saying where they went. */
export default createAction(routes.export, async (ctx) => {
	let notice = await exportNotes(ctx.notes, ctx.session, ctx.intl);
	if (notice !== undefined) flashNotice(ctx.session, notice);
	return redirectTo(ctx.request, routes.home.index.href());
});
