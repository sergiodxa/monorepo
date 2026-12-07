/**
 * The Import… button: an open panel picks a Markdown or text file, and each of its
 * lines becomes a note. Cancelling the panel comes back without a notice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { importNotes } from "~/app/services/transfer";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Imports a file's lines as notes and comes back home, saying how many. */
export default createAction(routes.import, async (ctx) => {
	let notice = await importNotes(ctx.notes, ctx.intl);
	if (notice !== undefined) flashNotice(ctx.session, notice);
	return redirectTo(ctx.request, routes.home.index.href());
});
