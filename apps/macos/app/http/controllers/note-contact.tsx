/**
 * The Add a Contact button on a note's page: the system contact picker opens over the window,
 * and the picked contact joins the note as its last line before the page comes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { numberParam } from "~/app/http/validators/params";
import { mentionContact } from "~/app/services/note-actions";
import { flashNotice } from "~/app/services/notice";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Adds a picked contact to the note at `:index`; a missing note comes back home. */
export default createAction(routes.noteContact, async (ctx) => {
	let index = numberParam(ctx.params, "index");
	let note = index === undefined ? undefined : (await ctx.notes.list())[index];
	if (index === undefined || note === undefined) {
		return redirectTo(ctx.request, routes.home.index.href());
	}
	let notice = await mentionContact(ctx.notes, note, ctx.intl, ctx.request.signal);
	if (notice !== undefined) flashNotice(ctx.session, notice);
	return redirectTo(ctx.request, routes.note.href({ index: String(index) }));
});
