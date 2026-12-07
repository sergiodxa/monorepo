/**
 * One note on its own, the page a note's window or tab shows, with the notice its last
 * button flashed and the places it names. An index past the end of the list, such as a window left open after
 * Delete all, is the not-found page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { numberParam } from "~/app/http/validators/params";
import { notePlaces } from "~/app/services/note-places";
import { takeNotice } from "~/app/services/notice";
import NotFoundView from "~/resources/views/not-found";
import NoteView from "~/resources/views/note";
import routes from "~/routes/web";

import { page } from "./page";

/** GET /notes/:index, counting from the newest note as the list stores them. */
export default createAction(routes.note, async (ctx) => {
	let index = numberParam(ctx.params, "index");
	let note = index === undefined ? undefined : (await ctx.notes.list())[index];
	if (index === undefined || note === undefined) {
		return page(
			ctx.intl,
			ctx.intl.t("titles.notFound"),
			<NotFoundView path={ctx.url.pathname} />,
			404,
		);
	}
	return page(
		ctx.intl,
		ctx.intl.t("titles.note", { number: index + 1 }),
		<NoteView
			note={{ ...note, index }}
			notice={takeNotice(ctx.session)}
			places={await notePlaces(note.body, ctx.request.signal)}
		/>,
	);
});
