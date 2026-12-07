/**
 * The Remind Me Tomorrow button on a note's page: adds the note to Reminders, due tomorrow
 * morning, and comes back to the note saying whether Reminders took it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { numberParam } from "~/app/http/validators/params";
import { remindTomorrow } from "~/app/services/note-actions";
import { flashNotice } from "~/app/services/notice";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Adds the note at `:index` to Reminders; a missing note comes back home. */
export default createAction(routes.noteRemind, async (ctx) => {
	let index = numberParam(ctx.params, "index");
	let note = index === undefined ? undefined : (await ctx.notes.list())[index];
	if (index === undefined || note === undefined) {
		return redirectTo(ctx.request, routes.home.index.href());
	}
	flashNotice(ctx.session, await remindTomorrow(note, ctx.intl));
	return redirectTo(ctx.request, routes.note.href({ index: String(index) }));
});
